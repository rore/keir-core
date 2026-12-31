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
REVISIONS = {"source": 5, "dcm": 6, "artifact": 6, "scenario": 6}
NAMES = tuple(REVISIONS)


def deny_retrieval(uri):
    raise NoSuchResource(ref=uri)


def validators():
    if version("jsonschema") != "4.26.0":
        raise RuntimeError("Use the pinned development requirements in an isolated environment.")
    schemas = {name: read_document(ROOT / "schemas" / f"{name}.schema.json") for name in NAMES}
    for name, schema in schemas.items():
        if schema["$id"] != f"urn:keir:schema:{name}:{REVISIONS[name]}":
            raise ValueError(f"Unexpected {name} schema ID")
        Draft202012Validator.check_schema(schema)
    registry = Registry(retrieve=deny_retrieval).with_resources(
        (schema["$id"], Resource.from_contents(schema)) for schema in schemas.values()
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


FIXTURES = {
    "core": {"source": ("source*.json",), "dcm": ("dcm*.json",), "artifact": ("artifact*.json",),
             "scenario": ("scenarios/*/*.json",)},
    "evaluation": {"source": ("*source.json",), "dcm": ("dcm.json",), "artifact": ("*artifact.json",)},
    "settings": {"source": ("*-source.json",), "dcm": ("dcm.json",), "artifact": ("*-artifact.json",),
                 "scenario": ("defaults.json", "empty.json", "later.json")},
    "text": {"source": ("*.keir.json",), "dcm": ("*-dcm.json",), "artifact": ("*-artifact.json",)},
}


def check_fixtures(schemas):
    count = 0
    for folder, kinds in FIXTURES.items():
        for name, patterns in kinds.items():
            for pattern in patterns:
                paths = sorted((ROOT / "conformance" / folder).glob(pattern))
                if not paths:
                    raise ValueError(f"No {name} fixtures matched {folder}/{pattern}")
                for path in paths:
                    errors = diagnostics(schemas[name], read_document(path))
                    if errors:
                        raise ValueError(f"{path.relative_to(ROOT)}: {json.dumps(errors)}")
                    count += 1
    core = ROOT / "conformance" / "core"
    for group in ("guard", "guard-input", "guard-handler", "guard-reversed", "guarded-result",
                  "guarded-result-read", "guarded-result-handler", "guarded-result-unused"):
        if not any((core / "scenarios" / group).glob("*.json")):
            raise ValueError(f"No scenarios matched {group}")
    samples = {"source": read_document(core / "source-handler.json"), "dcm": read_document(core / "dcm.json"),
               "artifact": read_document(core / "artifact.json"),
               "scenario": read_document(core / "scenarios" / "main" / "normal.json")}
    mutants = identity_mutants(samples) + model_mutants(samples) + decision_mutants(samples, core)
    for name, changes in mutants:
        if schemas[name].is_valid({**samples[name], **changes}):
            raise ValueError(f"{name} accepted invalid fields {', '.join(changes)}")
    check_settings(schemas["scenario"])
    rejections = len(mutants) + check_scenario_rejections(schemas["scenario"], core)
    print(f"Validated {count} fixtures and {rejections} structural rejections. Native checks remain required.")


def check_settings(schema):
    """A scenario carries settings and their digest together, or neither."""
    configured = read_document(ROOT / "conformance" / "settings" / "defaults.json")
    given = {key: value for key, value in configured["given"].items() if key != "params"}
    outcome = {key: value for key, value in configured["expect"]["outcome"].items() if key != "configDigest"}
    plain = {**configured, "given": given, "expect": {**configured["expect"], "outcome": outcome}}
    if not schema.is_valid(plain):
        raise ValueError("Scenario schema rejects a rule without settings")
    for document in ({**configured, "given": given}, {**plain, "given": configured["given"]}):
        if schema.is_valid(document):
            raise ValueError("Scenario schema must take settings and their digest together or not at all")


def identity_mutants(samples):
    model_ref = samples["artifact"]["modelRef"]
    mutants = [("source", {"language": language}) for language in ("keir/1", "keir/2", "keir/3", "keir/4", "keir/6", "keir/v0")]
    for old in (1, 2, 3, 4, 5, 7):
        mutants += [("dcm", {"format": f"keir-dcm/{old}"}), ("artifact", {"format": f"keir-artifact/{old}"}),
                    ("artifact", {"modelRef": {**model_ref, "format": f"keir-dcm/{old}"}}),
                    ("scenario", {"format": f"keir-scenario/{old}"})]
    mutants += [("artifact", {"compiler": f"keir-compiler-java/{producer}"})
                for producer in ("0.1.0-SNAPSHOT", "0.8.0", "0.9.0-preview", "0.9.1")]
    mutants += [("artifact", {"modelRef": {**model_ref, "descriptorRecipe": f"keir-record-descriptors/{recipe}"}})
                for recipe in (1, 2, 4)]
    return mutants


def model_mutants(samples):
    types = samples["dcm"]["types"]
    mutants = [("dcm", {"assurance": "HOST_BOUND_SINGLE_WRITE"}), ("artifact", {"profile": "keir-effect/4"})]
    for name in ("Integer", "Decimal"):
        mutants.append(("dcm", {"types": {**types, name: {"kind": "nominal", "base": "String"}}}))
        mutants.append(("dcm", {"types": {**types, "Numbers": {"kind": "list", "element": name, "maxItems": 16}}}))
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
    mutants = []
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
    parser.add_argument("schema", nargs="?", choices=NAMES)
    parser.add_argument("document", nargs="?", type=Path)
    args = parser.parse_args()
    if bool(args.schema) != bool(args.document):
        parser.error("Supply both schema name and JSON document, or neither to run checks.")
    if not args.schema:
        try:
            check_fixtures(validators())
        except (OSError, ValueError) as error:
            print(error, file=sys.stderr)
            return 1
        return 0
    validator = validators()[args.schema]
    report = document_report(validator, lambda: read_document(args.document))
    print(json.dumps(report))
    return not report["valid"]


if __name__ == "__main__":
    sys.exit(main())
