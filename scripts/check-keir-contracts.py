#!/usr/bin/env python3
"""Check decoded public Keir structure. Native validation remains required."""
import argparse
from importlib.metadata import version
from itertools import product
import json
from pathlib import Path
import sys

from jsonschema import Draft202012Validator
from referencing import Registry, Resource
from referencing.exceptions import NoSuchResource

ROOT = Path(__file__).resolve().parents[1]
NAMES = ("source", "dcm", "artifact", "scenario")
REVISIONS = (1, 2, 3, 4, 5, 6)


def deny_retrieval(uri):
    raise NoSuchResource(ref=uri)


def validators(revision):
    if version("jsonschema") != "4.26.0":
        raise RuntimeError("Use the pinned development requirements in an isolated environment.")
    schema_revisions = {name: revision - 1 if name == "source" and revision >= 3 else revision for name in NAMES}
    schemas = {
        name: read_document(ROOT / "schemas" / f"{name}-{schema_revisions[name]}" / f"{name}.schema.json")
        for name in NAMES
    }
    for name, schema in schemas.items():
        if schema["$id"] != f"urn:keir:schema:{name}:{schema_revisions[name]}":
            raise ValueError(f"Unexpected {name} schema ID")
        Draft202012Validator.check_schema(schema)
    resources = list(schemas.values())
    if revision >= 4:
        for name, current in schema_revisions.items():
            for old in range(2 if name == "source" else 3, current):
                resources.append(read_document(ROOT / "schemas" / f"{name}-{old}" / f"{name}.schema.json"))
    registry = Registry(retrieve=deny_retrieval).with_resources(
        (schema["$id"], Resource.from_contents(schema)) for schema in resources
    )
    return {name: Draft202012Validator(schema, registry=registry) for name, schema in schemas.items()}


def diagnostics(validator, value):
    errors = sorted(validator.iter_errors(value), key=lambda error: (tuple(map(str, error.absolute_path)), str(error.validator)))
    return [{"code": "STRUCTURE_INVALID", "path": "".join("/" + str(part).replace("~", "~0").replace("/", "~1") for part in error.absolute_path),
             "keyword": error.validator, "message": "Value does not satisfy the structural schema."} for error in errors]


def read_document(path):
    with path.open("rb") as stream:
        raw = stream.read(1_048_577)
    if len(raw) > 1_048_576:
        raise ValueError("Tool input bound")
    return json.loads(raw)


def check_scenario_rejections(validator, fixtures):
    vectors = read_document(fixtures / "scenario-vectors.json")["vectors"]
    structural = [vector for vector in vectors if vector["expect"] == "structural"]
    if not structural:
        raise ValueError("No shared structural scenario rejections")
    for vector in structural:
        if "utf8" in vector:
            raw = vector["utf8"]
        else:
            path = fixtures / "scenarios" / (vector["scenario"] + ".json")
            raw = path.read_text(encoding="utf-8")
            before, after = vector["replace"]
            if before not in raw:
                raise ValueError(f"Scenario vector target is missing: {vector['id']}")
            raw = raw.replace(before, after, 1)
        if validator.is_valid(json.loads(raw)):
            raise ValueError(f"Schema accepted scenario vector {vector['id']}")
    return len(structural)


def check_fixtures(schemas, revision):
    if revision == 5:
        return check_configured_schemas(schemas)
    if revision == 6:
        return check_current_schemas(schemas)
    if revision == 4:
        return check_numeric_schemas(schemas)
    fixtures = ROOT / "conformance" / f"keir-{revision}"
    if revision == 3:
        for group in ("guard", "guard-input", "guard-handler", "guard-reversed", "guarded-result",
                      "guarded-result-read", "guarded-result-handler", "guarded-result-unused"):
            if not any((fixtures / "scenarios" / group).glob("*.json")):
                raise ValueError(f"No scenarios matched {group}")
    patterns = {
        "source": "source-handler.json" if revision == 1 else "source*.json",
        "dcm": "dcm*.json",
        "artifact": "artifact*.json",
        "scenario": "scenarios/*/*.json",
    }
    samples = {}
    count = 0
    for name, pattern in patterns.items():
        paths = sorted(fixtures.glob(pattern))
        if name == "artifact" and revision == 3:
            current = sorted((fixtures / "producers" / "0.4.0").glob("artifact*.json"))
            if not current:
                raise ValueError("No separately pinned current-producer artifacts")
            paths.extend(current)
        if not paths:
            raise ValueError(f"No {name} fixtures matched {pattern}")
        for path in paths:
            document = read_document(path)
            errors = diagnostics(schemas[name], document)
            if errors:
                raise ValueError(f"{path.relative_to(ROOT)}: {json.dumps(errors)}")
            samples.setdefault(name, document)
            count += 1

    mutants = [
        ("source", {"language": "keir/v0"}),
        ("dcm", {"format": "keir-dcm/effect-4"}),
        ("dcm", {"assurance": "HOST_BOUND_SINGLE_WRITE"}),
        ("artifact", {"format": "keir-artifact/effect-4"}),
        ("artifact", {"profile": "keir-effect/4"}),
        ("artifact", {"compiler": "keir-compiler-java/0.1.0-SNAPSHOT"}),
        ("artifact", {"modelRef": {**samples["artifact"]["modelRef"], "format": "keir-dcm/effect-4"}}),
    ]
    if revision >= 2:
        mutants.extend(workflow_mutants(samples))
    if revision == 3:
        mutants.extend(decision_mutants(samples, fixtures))
    for name, changes in mutants:
        if schemas[name].is_valid({**samples[name], **changes}):
            raise ValueError(f"{name} accepted invalid fields {', '.join(changes)}")

    rejections = len(mutants) + check_scenario_rejections(schemas["scenario"], fixtures)
    print(f"Validated {count} public /{revision} fixtures and {rejections} structural rejections. Native checks remain required.")


def check_numeric_schemas(schemas):
    """Check new closed identities against retained shapes, without relabeling stored fixtures."""
    from copy import deepcopy
    corpus = ROOT / "conformance" / "keir-3"
    samples = {"source": read_document(corpus / "source-handler.json"),
               "dcm": read_document(corpus / "dcm.json"),
               "artifact": read_document(corpus / "producers" / "0.4.0" / "artifact.json"),
               "scenario": read_document(next((corpus / "scenarios" / "main").glob("*.json")))}
    samples["source"]["language"] = "keir/3"
    samples["dcm"]["format"] = "keir-dcm/4"
    artifact = samples["artifact"]
    artifact.update(format="keir-artifact/4", compiler="keir-compiler-java/0.5.0")
    artifact["modelRef"].update(format="keir-dcm/4", descriptorRecipe="keir-record-descriptors/3")
    samples["scenario"]["format"] = "keir-scenario/4"
    for name, sample in samples.items():
        if not schemas[name].is_valid(sample):
            raise ValueError(f"New {name} schema rejects its supported structure")
    retained = deepcopy(artifact)
    retained["modelRef"].update(format="keir-dcm/3", descriptorRecipe="keir-record-descriptors/2")
    if not schemas["artifact"].is_valid(retained):
        raise ValueError("Artifact /4 rejects retained-authoring tuple")
    for model, recipe in (("keir-dcm/3", "keir-record-descriptors/3"), ("keir-dcm/4", "keir-record-descriptors/2")):
        crossed = deepcopy(artifact)
        crossed["modelRef"].update(format=model, descriptorRecipe=recipe)
        if schemas["artifact"].is_valid(crossed):
            raise ValueError("Artifact /4 accepts crossed descriptor tuple")
    for producer in ("0.2.0", "0.3.0", "0.3.1", "0.4.0"):
        if schemas["artifact"].is_valid({**artifact, "compiler": "keir-compiler-java/" + producer}):
            raise ValueError("Artifact /4 accepts a relabeled old producer")
    for name in ("Integer", "Decimal"):
        model = deepcopy(samples["dcm"])
        model["types"][name] = {"kind": "nominal", "base": "String"}
        if schemas["dcm"].is_valid(model):
            raise ValueError("Numeric model accepts a reserved type name")
        model = deepcopy(samples["dcm"])
        model["types"]["NumericList"] = {"kind": "list", "element": name, "maxItems": 16}
        if schemas["dcm"].is_valid(model):
            raise ValueError("Numeric model accepts numeric list elements")
    print("Validated four new closed schemas and both 0.5 artifact tuples; native numeric checks remain required.")


def check_configured_schemas(schemas):
    fixture = ROOT / "conformance" / "keir-5" / "configured"
    retained = validators(4)
    paths = {"source": ("review-source", "summary-source"), "dcm": ("dcm",),
             "artifact": ("review-artifact", "summary-artifact"),
             "scenario": ("defaults", "empty", "later")}
    for kind, names in paths.items():
        for name in names:
            document = read_document(fixture / f"{name}.json")
            if not schemas[kind].is_valid(document):
                raise ValueError(f"Configured {kind} schema rejects {name}")
            if retained[kind].is_valid(document):
                raise ValueError(f"Retained {kind} schema accepts {name}")
    artifact = read_document(fixture / "review-artifact.json")
    scenario = read_document(fixture / "defaults.json")
    mutants = [
        ("artifact", {**artifact, "compiler": "keir-compiler-java/0.6.0"}),
        ("artifact", {**artifact, "modelRef": {**artifact["modelRef"], "format": "keir-dcm/4"}}),
        ("scenario", {**scenario, "given": {"input": {}, "fixture": "review"}}),
    ]
    for kind, document in mutants:
        if schemas[kind].is_valid(document):
            raise ValueError(f"Configured {kind} schema accepts a crossed or incomplete tuple")
    print("Validated configured fixtures and crossed or incomplete tuples. Native settings checks remain required.")


def check_current_schemas(schemas):
    fixture = ROOT / "conformance" / "keir-6"
    files = {"source": "{}.keir.json", "dcm": "{}-dcm.json", "artifact": "{}-artifact.json"}
    for name in ("text", "plain"):
        for kind, file in files.items():
            if not schemas[kind].is_valid(read_document(fixture / file.format(name))):
                raise ValueError(f"Current {kind} schema rejects {name}")
    settings = read_document(ROOT / "conformance" / "keir-5" / "configured" / "defaults.json")
    configured = {**settings, "format": "keir-scenario/6"}
    given = {key: value for key, value in configured["given"].items() if key != "params"}
    outcome = {key: value for key, value in configured["expect"]["outcome"].items() if key != "configDigest"}
    plain = {**configured, "given": given, "expect": {**configured["expect"], "outcome": outcome}}
    for document, valid in ((configured, True), (plain, True), ({**configured, "given": given}, False),
                            ({**plain, "given": configured["given"]}, False)):
        if schemas["scenario"].is_valid(document) != valid:
            raise ValueError("Current scenario schema must take settings and their digest together or not at all")
    print("Validated the current format with and without settings. Native checks remain required.")


def workflow_mutants(samples):
    model_ref = samples["artifact"]["modelRef"]
    types = samples["dcm"]["types"]
    mutants = [
        ("source", {"language": "keir/1"}),
        ("dcm", {"format": "keir-dcm/1"}),
        ("artifact", {"format": "keir-artifact/1"}),
        ("artifact", {"compiler": "keir-compiler-java/0.1.0"}),
        ("artifact", {"modelRef": {**model_ref, "format": "keir-dcm/1"}}),
        ("artifact", {"modelRef": {**model_ref, "descriptorRecipe": "keir-record-descriptors/1"}}),
        ("scenario", {"format": "keir-scenario/1"}),
    ]
    for bound in (-1, 17, 1.5):
        probe = {"kind": "list", "element": "String", "maxItems": bound}
        mutants.append(("dcm", {"types": {**types, "ProbeList": probe}}))
    for field in ({"type": "Boolean"}, {"type": "Boolean", "optional": False},
                  {"type": "Boolean", "optional": True, "extra": True}):
        probe = {"kind": "record", "fields": {"flag": field}}
        mutants.append(("dcm", {"types": {**types, "ProbeRecord": probe}}))
    capabilities = samples["dcm"]["capabilities"]
    capability_id, capability = next(iter(capabilities.items()))
    for binding, optional in (("agent", False), ("host", True)):
        probe = {"type": "String", "binding": binding, "optional": optional}
        parameters = {**capability["parameters"], "probe": probe}
        changed = {**capability, "parameters": parameters}
        mutants.append(("dcm", {"capabilities": {**capabilities, capability_id: changed}}))
    return mutants


def decision_mutants(samples, fixtures):
    model_ref = samples["artifact"]["modelRef"]
    mutants = [
        ("source", {"language": "keir/3"}),
        ("dcm", {"format": "keir-dcm/2"}),
        ("artifact", {"format": "keir-artifact/2"}),
        ("artifact", {"compiler": "keir-compiler-java/0.2.0"}),
        ("artifact", {"modelRef": {**model_ref, "format": "keir-dcm/2"}}),
        ("artifact", {"modelRef": {**model_ref, "descriptorRecipe": "keir-record-descriptors/3"}}),
        ("scenario", {"format": "keir-scenario/2"}),
    ]
    for pin in samples["artifact"]["environment"]:
        mutants.append(("artifact", {"environment": {**samples["artifact"]["environment"], pin: "0.0.0"}}))
    guard = read_document(fixtures / "dcm-guard.json")
    entry_id, entry = next(iter(guard["entrypoints"].items()))
    for trigger, placement, kind, grant in product(
            ("EVENT", "REQUEST"), ("AFTER_COMMIT", "BEFORE_COMMIT"), ("EVENT_REPORT", "DECISION"), (None, 0, 1, 2)):
        if ((trigger, placement, kind) == ("EVENT", "AFTER_COMMIT", "EVENT_REPORT") and grant in (None, 0, 1)
                or (trigger, placement, kind) == ("REQUEST", "BEFORE_COMMIT", "DECISION") and grant in (None, 0)):
            continue
        changed = {**entry, "trigger": trigger, "placement": placement, "consumer": {**entry["consumer"], "kind": kind}}
        changed.pop("effectGrant", None)
        if grant is not None:
            changed["effectGrant"] = grant
        mutants.append(("dcm", {**guard, "entrypoints": {entry_id: changed}}))
    invalid_consumption = [
        {"status": "ALLOWED"},
        {"status": "DENIED"},
        {"status": "ALLOWED", "result": {"decision": "DENY"}},
        {"status": "DENIED", "result": {"decision": "ALLOW"}},
        {"status": "ALLOWED", "result": {}},
        {"status": "ALLOWED", "result": {"decision": "UNKNOWN"}},
        {"status": "ALLOWED", "result": {"decision": "ALLOW", "message": []}},
        {"status": "ALLOWED", "result": {"decision": "ALLOW", "message": 1}},
        {"status": "ALLOWED", "result": {"decision": "ALLOW", "message": "x" * 257}},
        {"status": "ALLOWED", "result": {"decision": "ALLOW"}, "code": "EXTRA"},
        {"status": "BLOCKED", "result": {"decision": "ALLOW"}},
        {"status": "BLOCKED", "code": "FAILED"},
    ]
    for consumption in invalid_consumption:
        mutants.append(("scenario", {"expect": {**samples["scenario"]["expect"], "consumption": consumption}}))
    return mutants


def document_report(validator, load):
    try:
        errors = diagnostics(validator, load())
    except (OSError, ValueError, RecursionError):
        errors = [{"code": "DOCUMENT_INVALID", "path": "", "message": "Provide one bounded decoded JSON document."}]
    return {"valid": not errors, "diagnostics": errors}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--revision", type=int, choices=REVISIONS,
                        help="Schema revision (default: 1 for a document, all for fixture checks)")
    parser.add_argument("schema", nargs="?", choices=NAMES)
    parser.add_argument("document", nargs="?", type=Path)
    args = parser.parse_args()
    if bool(args.schema) != bool(args.document):
        parser.error("Supply both schema name and JSON document, or neither to run checks.")
    if not args.schema:
        revisions = (args.revision,) if args.revision else REVISIONS
        try:
            for revision in revisions:
                check_fixtures(validators(revision), revision)
        except (OSError, ValueError) as error:
            print(error, file=sys.stderr)
            return 1
        return 0
    validator = validators(args.revision or 1)[args.schema]
    report = document_report(validator, lambda: read_document(args.document))
    print(json.dumps(report))
    return not report["valid"]


if __name__ == "__main__":
    sys.exit(main())
