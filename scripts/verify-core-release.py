#!/usr/bin/env python3
"""Verify a Core release asset set and optionally smoke-test its installed packages."""

import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys
import tarfile
import tempfile
from zipfile import BadZipFile, ZipFile
from xml.etree import ElementTree

from release_maven import maven_command
from release_profile import AUTHORING_ASSET, COMPILER

REPO = Path(__file__).resolve().parents[1]
NOTICE_LOCK = Path(__file__).resolve().with_name("release-core-notices") / "lock.json"
OUTCOMES = [
    "task1 CREATED CONFIRMED | Follow up",
    "task2 NO_OP -",
    "task3 UNCERTAIN UNKNOWN",
]
DECISION_OUTCOMES = [
    "allow ALLOWED | native attempts=1",
    "deny DENIED | native attempts=0 | Operation restricted.",
    "unavailable BLOCKED | native attempts=0",
]


# Test-only public-API consumers, materialized in the isolated smoke directory.
NODE_SMOKE = r'''
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindModel, prepareProgram, invokeProgram, normalizeInteger, normalizeDecimal } from '@keir/runtime-node';
const cases = JSON.parse(readFileSync(process.argv[2]));
for (const row of cases) {
  const modelBytes = readFileSync(row.model), model = JSON.parse(modelBytes), scenario = row.scenario;
  const key = Object.freeze({}), calls = [];
  let now = 0, callbackError;
  const binding = bindModel(modelBytes, Object.fromEntries(Object.entries(model.capabilities).map(([id, capability]) => [id, {
    version: capability.version, mode: 'simulation', keyType: model.hostKey.type,
    invoke(args, protectedArgs, remaining, context) {
      try {
        const stub = scenario.stubs[calls.length];
        assert.equal(id, stub.capability); assert.equal(context.requestKey, key);
        assert.deepEqual(context.event, row.event); assert.ok(remaining > 0);
        assert.deepEqual({ ...args }, stub.args); assert.deepEqual({ ...protectedArgs }, stub.protectedArgs);
        calls.push({ step: stub.step, capability: id, version: capability.version,
          args: { ...args }, protectedArgs: { ...protectedArgs } });
        if (scenario.given.fixture === 'response-expired') now = 10000;
        return stub.response;
      } catch (error) { callbackError = error; throw error; }
    },
  }])));
  assert.equal(binding.diagnostic, null);
  const settings = Object.hasOwn(scenario.given, 'params') ? [scenario.given.params] : [];
  const prepared = prepareProgram(readFileSync(row.artifact), binding.boundModel, ...settings);
  assert.equal(prepared.diagnostic, null);
  const outcome = await invokeProgram(prepared.prepared, scenario.given.input, {
    bindings: row.bindings, requestKey: key, event: row.event,
    deadline: { clock: { nowMs: () => now }, expiresAtMs: 10000 },
  });
  if (callbackError) throw callbackError;
  assert.deepEqual(calls, scenario.expect.calls);
  assert.deepEqual(JSON.parse(JSON.stringify(outcome)), scenario.expect.outcome);
  console.log(JSON.stringify(outcome));
}
for (const spec of JSON.parse(readFileSync(process.argv[3])).normalization) {
  const input = Object.hasOwn(spec, 'repeat') ? spec.repeat.repeat(spec.count) : spec.input;
  const normalize = spec.kind === 'integer' ? normalizeInteger : normalizeDecimal;
  if (spec.expected === 'ERROR') assert.throws(() => normalize(input), TypeError);
  else assert.equal(normalize(input), spec.expected);
}
'''

JAVA_SMOKE = r'''
import dev.keir.runtime.KeirRuntime;
import dev.keir.runtime.KeirRuntime.*;
import com.fasterxml.jackson.core.*;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.CompletableFuture;
class PackageSmoke {
  static void check(boolean value) { if (!value) throw new AssertionError("Packaged outcome/context mismatch"); }
  @SuppressWarnings("unchecked") static Map<String,Object> map(Object value) { return (Map<String,Object>)value; }
  @SuppressWarnings("unchecked") static List<Object> list(Object value) { return (List<Object>)value; }
  static Object json(byte[] bytes) throws Exception {
    try (var parser = new JsonFactory().createParser(bytes)) { parser.nextToken(); return value(parser); }
  }
  static Object value(JsonParser parser) throws Exception {
    return switch (parser.currentToken()) {
      case START_OBJECT -> {
        var result = new LinkedHashMap<String,Object>();
        while (parser.nextToken() != JsonToken.END_OBJECT) {
          String key = parser.currentName(); parser.nextToken(); result.put(key, value(parser));
        }
        yield result;
      }
      case START_ARRAY -> {
        var result = new ArrayList<Object>();
        while (parser.nextToken() != JsonToken.END_ARRAY) result.add(value(parser));
        yield result;
      }
      case VALUE_STRING -> parser.getText();
      case VALUE_TRUE -> true;
      case VALUE_FALSE -> false;
      case VALUE_NUMBER_INT -> parser.getLongValue();
      case VALUE_NULL -> null;
      default -> throw new AssertionError("Unexpected fixture token");
    };
  }
  public static void main(String[] args) throws Exception {
    for (Object raw : list(map(json(Files.readAllBytes(Path.of(args[1])))).get("normalization"))) {
      var spec = map(raw);
      Object input = spec.containsKey("repeat") ? ((String)spec.get("repeat")).repeat(((Number)spec.get("count")).intValue()) : spec.get("input");
      // Java has only String overloads: a numeric argument is rejected by the Java type checker.
      if (input != null && !(input instanceof String)) { check("ERROR".equals(spec.get("expected"))); continue; }
      try {
        String result = "integer".equals(spec.get("kind")) ? KeirRuntime.normalizeInteger((String)input) : KeirRuntime.normalizeDecimal((String)input);
        check(result.equals(spec.get("expected")));
      } catch (IllegalArgumentException invalid) { check("ERROR".equals(spec.get("expected"))); }
    }
    for (Object raw : list(json(Files.readAllBytes(Path.of(args[0]))))) {
      var row = map(raw); var scenario = map(row.get("scenario")); var stubs = list(scenario.get("stubs"));
      byte[] modelBytes = Files.readAllBytes(Path.of((String)row.get("model"))); var model = map(json(modelBytes));
      var key = new Object(); var calls = new ArrayList<Object>(); long[] now = {0};
      var adapters = new LinkedHashMap<String,BoundEffectAdapter>();
      for (var entry : map(model.get("capabilities")).entrySet()) {
        String id = entry.getKey(); var capability = map(entry.getValue());
        adapters.put(id, new BoundEffectAdapter((String)capability.get("version"), "simulation",
          (String)map(model.get("hostKey")).get("type"), (business, protectedArgs, remaining, context) -> {
            var stub = map(stubs.get(calls.size()));
            check(id.equals(stub.get("capability")) && context.requestKey() == key && remaining > 0);
            check(context.event().equals(row.get("event")) && business.equals(stub.get("args"))
              && protectedArgs.equals(stub.get("protectedArgs")));
            calls.add(Map.of("step", stub.get("step"), "capability", id, "version", capability.get("version"),
              "args", business, "protectedArgs", protectedArgs));
            if ("response-expired".equals(map(scenario.get("given")).get("fixture"))) now[0] = 10000;
            return CompletableFuture.completedFuture(stub.get("response"));
          }));
      }
      var bound = KeirRuntime.bindModel(modelBytes, adapters); check(bound.succeeded());
      var artifact = Files.readAllBytes(Path.of((String)row.get("artifact")));
      var given = map(scenario.get("given"));
      var prepared = given.containsKey("params")
        ? KeirRuntime.prepareProgram(artifact, bound.boundModel(), given.get("params"))
        : KeirRuntime.prepareProgram(artifact, bound.boundModel());
      check(prepared.succeeded());
      var outcome = KeirRuntime.invokeBoundEffectProgram(prepared.prepared(), given.get("input"),
        new BoundEffectInvocation(map(row.get("bindings")), new Deadline(() -> now[0], 10000), key, map(row.get("event"))))
        .toCompletableFuture().join();
      check(calls.equals(map(scenario.get("expect")).get("calls")));
      if (!json(outcome.toJson()).equals(map(scenario.get("expect")).get("outcome")))
        throw new AssertionError("Unexpected complete outcome for " + scenario.get("id") + ": "
          + new String(outcome.toJson(), java.nio.charset.StandardCharsets.UTF_8));
      System.out.write(outcome.toJson()); System.out.println();
    }
  }
}
'''


def compile_pinned(compiler, work, source_path, model_path, expected):
    """Compile with the packaged compiler and require the exact stored artifact."""
    produced = run(["java", "-jar", str(compiler), str(source_path), str(model_path)],
                   cwd=work, capture_output=True, timeout=30).stdout
    if produced != expected or json.loads(produced)["compiler"] != COMPILER:
        raise ValueError(f"Packaged compiler differs from the fixture: {Path(source_path).name}")
    return produced


def core_smoke_inputs(source, compiler, work):
    """Representative calls, guards and guarded results from the shared corpus."""
    fixture = source / "conformance/core"
    cases = []
    for group in ("guarded-result", "guarded-result-read", "guarded-result-handler", "guarded-result-unused"):
        model = fixture / ("dcm-guarded-result-read.json" if group.endswith("-read") else "dcm-guarded-result.json")
        artifact = work / f"{group}.json"
        artifact.write_bytes(compile_pinned(compiler, work, fixture / f"source-{group}.json", model,
                                            pinned(fixture, f"artifact-{group}")))
        scenarios = sorted((fixture / "scenarios" / group).glob("*.json"))
        if not scenarios:
            raise ValueError("Missing required guarded-result package scenarios")
        for scenario in scenarios:
            cases.append({"model": str(model), "artifact": str(artifact), "scenario": json.loads(scenario.read_bytes())})
    if len(cases) != 15:
        raise ValueError("Guarded-result package scenario inventory changed")
    for artifact, model, scenario in (("artifact", "dcm", "main/normal"),
                                      ("artifact-guard", "dcm-guard", "guard/guard-deny"),
                                      ("artifact-guard-input", "dcm-guard", "guard-input/guard-input-allow")):
        pinned(fixture, artifact)
        cases.append({"model": str(fixture / f"{model}.json"), "artifact": str(fixture / f"{artifact}.json"),
                      "scenario": json.loads((fixture / f"scenarios/{scenario}.json").read_bytes())})
    for row in cases:
        model = json.loads(Path(row["model"]).read_bytes())
        artifact = json.loads(Path(row["artifact"]).read_bytes())
        decision = model["entrypoints"][artifact["entrypoint"]]["consumer"]["kind"] == "DECISION"
        protected = {name for step in artifact["steps"] if step["op"] == "CALL"
                     for name, parameter in model["capabilities"][step["capability"]]["parameters"].items()
                     if parameter["binding"] == "host"}
        if protected - {"actorId"}:
            raise ValueError("Smoke fixture needs an explicit protected-value mapping")
        row["bindings"] = {name: "user1" for name in protected}
        row["event"] = {"id": "attempt1", "source": "scope1"} if decision else {"id": "event1", "source": "task1"}
    return cases


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")


def pinned(directory, name):
    data = (directory / f"{name}.json").read_bytes()
    if (directory / f"{name}.sha256").read_text().strip() != "sha256:" + hashlib.sha256(data).hexdigest():
        raise ValueError(f"Fixture pin differs: {name}")
    return data


def numeric_smoke_inputs(source, compiler, work):
    """Reuse frozen compiler bytes and independent oracles; never import a source runtime."""
    corpus = source / "conformance/numbers"
    cases = []

    def row(name, model, artifact, input_value, outcome, *, stubs=(), bindings=None, event_source="owner1"):
        model_path, artifact_path = work / f"{name}-model.json", work / f"{name}-artifact.json"
        model_path.write_bytes(canonical(model)); artifact_path.write_bytes(canonical(artifact))
        return {"model": str(model_path), "artifact": str(artifact_path), "bindings": bindings or {},
                "event": {"id": "event1", "source": event_source},
                "scenario": {"id": name, "given": {"input": input_value, "fixture": "normal"}, "stubs": list(stubs),
                             "expect": {"calls": [{key: value for key, value in stub.items() if key != "response"} for stub in stubs],
                                        "outcome": outcome}}}

    def compile_exact(name, model, source_value, expected):
        model_path, source_path = work / f"{name}-model.json", work / f"{name}-source.json"
        model_path.write_bytes(canonical(model)); source_path.write_bytes(canonical(source_value))
        return json.loads(compile_pinned(compiler, work, source_path, model_path, expected))

    matrix = json.loads(pinned(corpus, "engine-matrix"))["cases"]
    if len(matrix) != 97:
        raise ValueError("Numeric engine matrix inventory changed")
    for spec in matrix:
        # Same independent complete-trace oracle used by both runtime integration suites.
        ids = ["a", "b", "i", "j", "flag", "text"] + (["d"] if spec["id"] in ("bind", "expression-only-size") else [])
        trace = [{"event": "INVOCATION_START"}]
        for name in ids:
            trace.extend(({"event": "STEP_START", "step": name}, {"event": "VALUE_BOUND", "step": name}))
        outcome = {"classification": "COMPLETED", "result": {"value": spec["expected"]}, "effects": []}
        if spec["expected"] in ("ERROR", "TIME_ERROR"):
            code = "BUDGET_EXCEEDED" if spec["expected"] == "TIME_ERROR" else "EXPRESSION_FAILED"
            outcome = {"classification": "LIMIT_EXCEEDED" if code == "BUDGET_EXCEEDED" else "FAILED",
                       "error": {"code": code, "path": "/return"}, "effects": []}
            trace.append({"event": "TERMINATED", "code": code})
        else:
            trace.extend(({"event": "RETURNED"}, {"event": "TERMINATED"}))
        outcome["trace"] = [{"sequence": i, **event} for i, event in enumerate(trace)]
        cases.append(row("matrix-" + spec["id"], spec["dcm"], spec["artifact"], spec["input"], outcome))

    for name in ("stock", "quote"):
        directory = source / "examples/numeric" / name
        model = json.loads(pinned(directory, "dcm"))
        artifact = compile_exact(name, model, json.loads((directory / "source.json").read_bytes()), pinned(directory, "artifact"))
        scenario = json.loads((directory / "scenarios/normal.json").read_bytes())
        entry = row(name, model, artifact, scenario["given"]["input"], scenario["expect"]["outcome"],
                    stubs=scenario["stubs"], bindings={"actorId": "user1"} if name == "stock" else {},
                    event_source="item1" if name == "stock" else "quote1")
        if name == "quote":
            entry["event"]["id"] = "attempt1"
        cases.append(entry)

    boundary = json.loads((corpus / "host-boundaries.json").read_bytes())
    artifact = compile_exact("boundaries", boundary["dcm"], boundary["source"], pinned(corpus, "host-boundaries-artifact"))
    for spec in boundary["cases"]:
        stubs = []
        for step, capability, args, response in (
                ("read", "numbers.read", {key: boundary["input"][key] for key in ("integer", "decimal")}, spec.get("read", boundary["read"])),
                ("written", "numbers.write", spec.get("args", {}), spec.get("write", boundary["write"]))):
            if len(stubs) < spec["calls"]:
                stubs.append({"step": step, "capability": capability, "version": "1", "args": args,
                              "protectedArgs": boundary["bindings"], "response": response})
        outcome = {**spec["expect"], "trace": [{"sequence": i, **event} for i, event in enumerate(boundary["traces"][spec["trace"]])]}
        cases.append(row("boundary-" + spec["id"], boundary["dcm"], artifact, spec.get("input", boundary["input"]), outcome,
                         stubs=stubs, bindings=spec.get("bindings", boundary["bindings"])))
    if len(cases) != 108:
        raise ValueError("Numeric installed-consumer inventory changed")
    return cases


def evaluation_smoke_inputs(source, compiler, work):
    fixture = source / "conformance/evaluation"
    model = fixture / "dcm.json"
    for prefix in ("", "sibling-", "local-"):
        (work / f"evaluation-{prefix}artifact.json").write_bytes(compile_pinned(
            compiler, work, fixture / f"{prefix}source.json", model, (fixture / f"{prefix}artifact.json").read_bytes()))

    cases = []
    for visible in (True, False):
        case_id = "evaluation-visible" if visible else "evaluation-hidden"
        args, bindings = {"id": "item1"}, {"actor": "user1"}
        call = {"step": "item", "capability": "review.get", "version": "1",
                "args": args, "protectedArgs": bindings}
        result = {"show": visible}
        trace = [{"event": "INVOCATION_START"}, {"event": "STEP_START", "step": "item"},
                 {"event": "CALL_DISPATCHED", "step": "item", "capability": "review.get"},
                 {"event": "CALL_SUCCEEDED", "step": "item", "capability": "review.get"},
                 {"event": "RETURNED"}, {"event": "TERMINATED"}]
        outcome = {"classification": "COMPLETED", "result": result, "effects": [],
                   "trace": [{"sequence": i, **event} for i, event in enumerate(trace)]}
        cases.append({
            "model": str(model), "artifact": str(work / "evaluation-artifact.json"),
            "bindings": bindings, "event": {"id": "request1", "source": "item1"},
            "scenario": {"id": case_id, "given": {"input": args, "fixture": "normal"},
                         "stubs": [{**call, "response": {"kind": "SUCCESS", "value": result}}],
                         "expect": {"calls": [call], "outcome": outcome}},
        })
    return cases


def configured_smoke_inputs(source, compiler, work):
    fixture = source / "conformance/settings"
    model = fixture / "dcm.json"
    cases = []
    for hook in ("review", "summary"):
        artifact = work / f"configured-{hook}.json"
        artifact.write_bytes(compile_pinned(compiler, work, fixture / f"{hook}-source.json", model,
                                            (fixture / f"{hook}-artifact.json").read_bytes()))
        for name in ("defaults", "empty", "later"):
            scenario = json.loads((fixture / f"{name}.json").read_bytes())
            cases.append({"model": str(model), "artifact": str(artifact), "bindings": {},
                          "event": {"id": "request1", "source": "item1"}, "scenario": scenario})
    return cases


def verify_assets(version, assets, checksums):
    manifest = checksums.read_bytes()
    expected = {
        "LICENSE",
        f"keir-compiler-cli-{version}.zip",
        f"keir-java-runtime-maven-{version}.zip",
        f"keir-runtime-node-{version}.tgz",
        AUTHORING_ASSET,
    }
    pins = {}
    for line in manifest.decode("ascii").splitlines():
        match = re.fullmatch(r"([0-9a-f]{64})  ([A-Za-z0-9_.-]+)", line)
        if not match:
            raise ValueError("Invalid SHA256SUMS entry")
        digest, name = match.groups()
        if name not in expected or name in pins:
            raise ValueError(f"Unexpected or duplicate checksum entry: {name}")
        pins[name] = digest
    if pins.keys() != expected or {path.name for path in assets.iterdir()} != expected | {"SHA256SUMS"}:
        raise ValueError("Release asset inventory differs from the expected set")
    if (assets / "SHA256SUMS").read_bytes() != manifest:
        raise ValueError("Release SHA256SUMS differs from the trusted manifest")
    for name, digest in pins.items():
        if hashlib.sha256((assets / name).read_bytes()).hexdigest() != digest:
            raise ValueError(f"Release digest mismatch: {name}")


def run(args, cwd=REPO, **kwargs):
    return subprocess.run(args, cwd=cwd, check=True, **kwargs)


def check_zip(archive, required, *, notices=False):
    names = set()
    for member in archive.infolist():
        name = member.filename
        mode = stat.S_IFMT(member.external_attr >> 16)
        if (name != member.orig_filename or name in names or mode not in (0, stat.S_IFREG) or "\\" in name or ":" in name
                or any(part in ("", ".", "..") for part in name.split("/"))):
            raise ValueError(f"Invalid ZIP member: {name}")
        names.add(name)
    extra = names - required
    if required - names or (extra and not (notices and all(name.startswith("third-party/") for name in extra))):
        raise ValueError("ZIP contents differ from the expected release layout")


def check_compiler_notices(archive, compiler_name):
    lock = json.loads(NOTICE_LOCK.read_bytes())["upstream"]
    notices = {f"third-party/{name}": info["sha256"] for name, info in lock.items()}
    check_zip(archive, {compiler_name, "LICENSE", "THIRD-PARTY.txt", *notices}, notices=True)
    for name, expected in notices.items():
        if hashlib.sha256(archive.read(name)).hexdigest() != expected:
            raise ValueError(f"Compiler ZIP notice differs from the reviewed bytes: {name}")


def check_maven_coordinates(parent, runtime, version):
    namespace = {"m": "http://maven.apache.org/POM/4.0.0"}
    parent_xml, runtime_xml = (ElementTree.fromstring(data) for data in (parent, runtime))
    expected_parent = ["dev.keir", "keir-parent", version]
    fields = ("groupId", "artifactId", "version")
    if ([parent_xml.findtext(f"m:{field}", namespaces=namespace) for field in fields] != expected_parent
            or [runtime_xml.findtext(f"m:parent/m:{field}", namespaces=namespace) for field in fields] != expected_parent
            or runtime_xml.findtext("m:artifactId", namespaces=namespace) != "keir-runtime-java"
            or runtime_xml.findtext("m:groupId", "dev.keir", namespace) != "dev.keir"
            or runtime_xml.findtext("m:version", version, namespace) != version):
        raise ValueError("Packaged Maven coordinates differ from the release version")


def mini_app_smoke(source, compiler, runtime_classpath):
    java_probe = source / "runtime-java/src/test/java/dev/keir/runtime/MiniAppSmoke.java"
    with tempfile.TemporaryDirectory(prefix="mini-app-probe-", dir=source) as classes:
        run(["javac", "-cp", runtime_classpath, "-d", classes, str(java_probe)], cwd=source, timeout=30)
        run(["java", "-Xmx256m", "-cp", os.pathsep.join([classes, runtime_classpath]),
             "dev.keir.runtime.MiniAppSmoke", str(source / "conformance")], cwd=source, timeout=30)
    node_probe = source / "examples/node-host/mini-app-smoke.mjs"
    shutil.copyfile(source / "runtime-node/test/mini-app.test.js", node_probe)
    run(["node", "--test", str(node_probe)], cwd=source, timeout=30)
    inventory = source / "examples/java-host/inventory/InventoryFixture.java"
    run(["java", "-Xmx256m", "-cp", os.pathsep.join([runtime_classpath, str(compiler)]), str(inventory)],
        cwd=source, timeout=30)


def authoring_smoke(source, example, assets, version, npm, npm_cache, offline):
    with ZipFile(assets / f"keir-compiler-cli-{version}.zip") as compiler, tarfile.open(assets / AUTHORING_ASSET) as package:
        jar = f"keir-compiler-java-{version}-cli.jar"
        for entry in compiler.namelist():
            path = entry if entry == jar else f"compiler-notices/{entry}"
            member = package.getmember(f"package/dist/{path}")
            if not member.isfile() or package.extractfile(member).read() != compiler.read(entry):
                raise ValueError(f"SDK compiler input differs from the release ZIP: {entry}")
    dependencies = json.loads((source / "authoring-sdk/package.json").read_bytes())["devDependencies"]
    run([npm, "install", str(assets / AUTHORING_ASSET), f"typescript@{dependencies['typescript']}",
         f"@types/node@{dependencies['@types/node']}", *(["--offline"] if offline else []),
         "--cache", str(npm_cache), "--ignore-scripts", "--no-audit", "--no-fund"], cwd=example, timeout=90)
    consumer = example / "authoring-types.mts"
    contract_probe = source / "authoring-sdk/smoke-types.mts"
    shutil.copyfile(contract_probe, consumer)
    run(["node", str(example / "node_modules/typescript/bin/tsc"), "--ignoreConfig",
         "--module", "nodenext", "--types", "node", "--strict", "--noEmit", str(consumer)], cwd=example, timeout=30)
    probe = example / "authoring-smoke.mjs"
    shutil.copyfile(source / "authoring-sdk/smoke.mjs", probe)
    run(["node", str(probe), str(source / "examples/numeric/stock")], cwd=example, timeout=30)
    for name in ("evaluation-smoke.mjs", "configured-smoke.mjs"):
        probe = example / name
        shutil.copyfile(source / "authoring-sdk" / name, probe)
        run(["node", str(probe)], cwd=example, timeout=90)
    print("Installed authoring SDK verified without React, including pinned packet and single/batch compilation.", flush=True)


def smoke(version, assets, revision, maven_repo, npm_cache, offline):
    if not re.fullmatch(r"[0-9a-f]{40}", revision):
        raise ValueError("Use a full Git commit ID for --smoke-revision")
    git = ["git", "--no-replace-objects"]
    if run([*git, "cat-file", "-t", revision], capture_output=True, text=True).stdout.strip() != "commit":
        raise ValueError("Smoke revision is not a Git commit")
    with tempfile.TemporaryDirectory(prefix="keir-release-smoke-") as directory:
        work = Path(directory)
        if work.resolve().is_relative_to(REPO.resolve()):
            raise ValueError("Package smoke must run outside the source checkout")
        source = work / "source"
        source_tar = work / "source.tar"
        run([*git, "archive", "--format=tar", f"--output={source_tar}", revision])
        with tarfile.open(source_tar) as archive:
            archive.extractall(source, filter="data")

        compiler_name = f"keir-compiler-java-{version}-cli.jar"
        compiler = work / compiler_name
        license_bytes = (assets / "LICENSE").read_bytes()
        with ZipFile(assets / f"keir-compiler-cli-{version}.zip") as archive:
            check_compiler_notices(archive, compiler_name)
            if archive.read("LICENSE") != license_bytes:
                raise ValueError("Compiler ZIP license differs from the release license")
            compiler.write_bytes(archive.read(compiler_name))
        example = source / "examples" / "node-host"
        programs = [("follow-up", "FollowUp.java", OUTCOMES), ("pre-operation", "BeforeOperation.java", DECISION_OUTCOMES)]
        artifacts = {}
        for name, _, _ in programs:
            artifacts[name] = work / f"{name}-artifact.json"
            with artifacts[name].open("wb") as output:
                run(["java", "-jar", str(compiler), str(example / name / "source.yaml"),
                     str(example / name / "dcm.json")], cwd=source, stdout=output)

        runtime_name = f"keir-runtime-java-{version}.jar"
        runtime = work / runtime_name
        runtime_pom = source / "runtime-java" / "pom.xml"
        with ZipFile(assets / f"keir-java-runtime-maven-{version}.zip") as archive:
            prefix = f"maven/dev/keir/keir-runtime-java/{version}"
            jar_path = f"{prefix}/{runtime_name}"
            pom_path = f"{prefix}/keir-runtime-java-{version}.pom"
            parent_path = f"maven/dev/keir/keir-parent/{version}/keir-parent-{version}.pom"
            check_zip(archive, {"LICENSE", jar_path, pom_path, parent_path})
            if archive.read("LICENSE") != license_bytes:
                raise ValueError("Maven ZIP license differs from the release license")
            parent_bytes, pom_bytes = archive.read(parent_path), archive.read(pom_path)
            check_maven_coordinates(parent_bytes, pom_bytes, version)
            (source / "pom.xml").write_bytes(parent_bytes)
            runtime_pom.write_bytes(pom_bytes)
            runtime.write_bytes(archive.read(jar_path))
        classpath = work / "classpath.txt"
        maven, maven_env = maven_command(source, maven_repo, offline)
        run([*maven, "-f", str(runtime_pom), "dependency:build-classpath", "-DincludeScope=runtime",
             f"-Dmdep.outputFile={classpath}"], cwd=source, env=maven_env)
        runtime_classpath = os.pathsep.join([str(runtime), classpath.read_text().strip()])
        java_results = {}
        for name, launcher, _ in programs:
            java_results[name] = run(["java", "-cp", runtime_classpath,
                                      str(example / name / launcher), str(artifacts[name])],
                                     cwd=source, capture_output=True, text=True)

        package_name = f"keir-runtime-node-{version}.tgz"
        package = assets / package_name
        package_dir = source / ".tools" / "packages"
        package_dir.mkdir(parents=True)
        shutil.copyfile(package, package_dir / package_name)
        lock_path = example / "package-lock.json"
        lock = json.loads(lock_path.read_bytes())
        locked_runtime = lock["packages"]["node_modules/@keir/runtime-node"]
        if locked_runtime["resolved"] != f"file:../../.tools/packages/{package_name}" or locked_runtime["version"] != version:
            raise ValueError("The teaching host lock does not select this runtime release")
        integrity = base64.b64encode(hashlib.sha512(package.read_bytes()).digest()).decode("ascii")
        locked_runtime["integrity"] = f"sha512-{integrity}"
        lock_path.write_text(json.dumps(lock), encoding="utf-8")
        npm = "npm.cmd" if os.name == "nt" else "npm"
        run([npm, "ci", *(["--offline"] if offline else []), "--cache", str(npm_cache),
             "--ignore-scripts", "--no-audit", "--no-fund"], cwd=example)
        for name, _, expected in programs:
            node_result = run(["node", str(example / name / "run.mjs"), str(artifacts[name])],
                              cwd=source, capture_output=True, text=True)
            for label, result in (("Java", java_results[name]), ("Node", node_result)):
                if result.stdout.splitlines() != expected:
                    raise ValueError(f"{label} package produced unexpected {name} outcomes: {result.stdout!r}")

        mini_app_smoke(source, compiler, runtime_classpath)

        cases = [case for inputs in (core_smoke_inputs, numeric_smoke_inputs, evaluation_smoke_inputs, configured_smoke_inputs)
                 for case in inputs(source, compiler, work)]
        manifest = work / "cases.json"
        manifest.write_text(json.dumps(cases), encoding="utf-8")
        numbers = str(source / "conformance/numeric-values.json")
        java_probe = work / "PackageSmoke.java"
        java_probe.write_text(JAVA_SMOKE, encoding="utf-8")
        node_probe = example / "package-smoke.mjs"
        node_probe.write_text(NODE_SMOKE, encoding="utf-8")
        java_result = run(["java", "-cp", runtime_classpath, str(java_probe), str(manifest), numbers],
                          cwd=work, capture_output=True, text=True, timeout=45)
        node_result = run(["node", str(node_probe), str(manifest), numbers], cwd=work,
                          capture_output=True, text=True, timeout=45)
        java_rows = [json.loads(line) for line in java_result.stdout.splitlines()]
        node_rows = [json.loads(line) for line in node_result.stdout.splitlines()]
        if java_rows != node_rows or java_rows != [row["scenario"]["expect"]["outcome"] for row in cases]:
            raise ValueError("Packaged runtime smoke outcomes differ")
        print(f"Packaged runtime smoke matched {len(cases)} complete outcomes per runtime.", flush=True)
        authoring_smoke(source, example, assets, version, npm, npm_cache, offline)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", required=True)
    parser.add_argument("--assets", required=True, type=Path)
    parser.add_argument("--checksums", type=Path, help="Trusted SHA256SUMS from the staged build")
    parser.add_argument("--smoke-revision", help="Full source commit for the packaged host examples")
    parser.add_argument("--maven-repo", type=Path)
    parser.add_argument("--npm-cache", type=Path)
    parser.add_argument("--offline", action="store_true")
    args = parser.parse_args()
    if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", args.version):
        parser.error("--version must be major.minor.patch")
    if args.smoke_revision and not (args.maven_repo and args.npm_cache):
        parser.error("--smoke-revision requires --maven-repo and --npm-cache")
    assets = args.assets.resolve()
    try:
        verify_assets(args.version, assets, args.checksums or assets / "SHA256SUMS")
        print("Verified Core asset inventory and checksums.", flush=True)
        if args.smoke_revision:
            smoke(args.version, assets, args.smoke_revision,
                  args.maven_repo.resolve(), args.npm_cache.resolve(), args.offline)
            print("Packaged compiler, Java and Node passed the host example smoke tests.")
    except subprocess.CalledProcessError as error:
        if error.stderr:
            print(error.stderr, file=sys.stderr)
        parser.exit(1, f"{error}\n")
    except (OSError, KeyError, ValueError, BadZipFile, tarfile.TarError, ElementTree.ParseError) as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()
