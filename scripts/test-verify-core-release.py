import hashlib
import json
from io import BytesIO
from pathlib import Path
import runpy
from subprocess import CompletedProcess
import tempfile
import unittest
from unittest.mock import patch
import warnings
from zipfile import ZipFile

from release_maven import maven_command

verifier = runpy.run_path(Path(__file__).with_name("verify-core-release.py"))
verify_assets = verifier["verify_assets"]


class ReleaseAssetTest(unittest.TestCase):
    def test_release_profile_matches_the_source(self):
        root = Path(__file__).resolve().parents[1]
        java = (root / "compiler-java/src/main/java/dev/keir/compiler/KeirCompiler.java").read_text(encoding="utf-8")
        self.assertIn(f'public static final String IDENTITY = "{verifier["COMPILER"]}";', java)
        sdk = json.loads((root / "authoring-sdk/package.json").read_bytes())
        self.assertEqual(verifier["AUTHORING_ASSET"], f"keir-authoring-{sdk['version']}.tgz")

    def inputs(self, name, fixture_compiler):
        # Transport stub only; real packaged compilation belongs to the installed-package smoke.
        root, select, sources = Path(__file__).resolve().parents[1], verifier[name], []

        def compile_stub(args, **kwargs):
            sources.append(Path(args[-2]).name)
            return CompletedProcess(args, 0, stdout=fixture_compiler(root, sources[-1]))

        with tempfile.TemporaryDirectory() as directory:
            with patch.dict(select.__globals__, {"run": lambda args, **kwargs: CompletedProcess(args, 0, stdout=b"changed")}):
                with self.assertRaisesRegex(ValueError, "Packaged compiler differs from the fixture"):
                    select(root, Path("compiler.jar"), Path(directory))
            with patch.dict(select.__globals__, {"run": compile_stub}):
                rows = select(root, Path("compiler.jar"), Path(directory))
            for row in rows:
                self.assertEqual(json.loads(Path(row["artifact"]).read_bytes())["compiler"], verifier["COMPILER"])
        return rows, sources

    def test_core_package_cases_keep_their_outcomes(self):
        rows, sources = self.inputs("core_smoke_inputs", lambda root, name: (
            root / "conformance/core" / name.replace("source-", "artifact-", 1)).read_bytes())
        self.assertEqual((len(rows), len(sources)), (18, 4))
        self.assertEqual(rows[0]["bindings"], {"actorId": "user1"})
        self.assertEqual(rows[-1]["bindings"], {})
        self.assertEqual([row["scenario"]["given"]["fixture"] for row in rows].count("response-expired"), 1)
        self.assertEqual(sum(row["scenario"]["expect"]["outcome"]["classification"] == "UNCERTAIN" for row in rows), 1)

    def test_numeric_package_cases_keep_their_outcomes(self):
        def artifact(root, name):
            name = name.removesuffix("-source.json")
            return (root / "conformance/numbers/host-boundaries-artifact.json" if name == "boundaries"
                    else root / "examples/numeric" / name / "artifact.json").read_bytes()

        rows, sources = self.inputs("numeric_smoke_inputs", artifact)
        self.assertEqual(sources, ["stock-source.json", "quote-source.json", "boundaries-source.json"])
        self.assertEqual(len(rows), 108)
        by_id = {row["scenario"]["id"]: row for row in rows}
        self.assertEqual(by_id["matrix-expression-only-size"]["scenario"]["expect"]["outcome"]["result"], {"value": True})
        self.assertEqual(by_id["stock"]["scenario"]["expect"]["calls"][1]["args"], {"itemId": "item1", "quantity": "3"})
        self.assertEqual(by_id["quote"]["event"], {"id": "attempt1", "source": "quote1"})
        self.assertEqual(by_id["boundary-bad-protected-integer"]["scenario"]["expect"]["calls"], [])
        invalid = by_id["boundary-unused-confirmed-invalid"]["scenario"]["expect"]["outcome"]
        self.assertEqual(invalid["error"]["code"], "ADAPTER_INVALID")
        self.assertEqual(invalid["effects"][0]["state"], "CONFIRMED")
        handler = by_id["boundary-handler-failure"]["scenario"]["expect"]["outcome"]
        self.assertEqual(handler["error"]["cause"], {"code": "DENIED", "path": "/steps/4"})

    def test_evaluation_and_settings_package_cases(self):
        for name, folder, count in (("evaluation_smoke_inputs", "evaluation", 2), ("configured_smoke_inputs", "settings", 6)):
            rows, _ = self.inputs(name, lambda root, source: (
                root / "conformance" / folder / source.replace("source", "artifact")).read_bytes())
            self.assertEqual(len(rows), count)
            self.assertEqual(all("params" in row["scenario"]["given"] for row in rows), folder == "settings")

    def test_rejects_changed_missing_and_extra_assets_or_changed_manifest(self):
        files = (
            "LICENSE",
            "keir-compiler-cli-0.2.0.zip",
            "keir-java-runtime-maven-0.2.0.zip",
            "keir-runtime-node-0.2.0.tgz",
            verifier["AUTHORING_ASSET"],
        )
        scratch = Path(__file__).resolve().parents[1] / ".tools"
        scratch.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=scratch) as directory:
            root = Path(directory)
            assets = root / "assets"
            assets.mkdir()
            manifest = "".join(f"{hashlib.sha256(name.encode()).hexdigest()}  {name}\n" for name in files)
            checksums = root / "trusted"
            checksums.write_text(manifest, encoding="ascii")
            (assets / "SHA256SUMS").write_bytes(checksums.read_bytes())
            for name in files:
                (assets / name).write_bytes(name.encode())
            verify_assets("0.2.0", assets, checksums)

            asset = assets / files[-1]
            asset.write_bytes(b"changed")
            with self.assertRaisesRegex(ValueError, "digest mismatch"):
                verify_assets("0.2.0", assets, checksums)
            asset.unlink()
            with self.assertRaisesRegex(ValueError, "inventory"):
                verify_assets("0.2.0", assets, checksums)
            asset.write_bytes(files[-1].encode())
            extra = assets / "extra.zip"
            extra.touch()
            with self.assertRaisesRegex(ValueError, "inventory"):
                verify_assets("0.2.0", assets, checksums)
            extra.unlink()
            (assets / "SHA256SUMS").write_bytes(b"changed")
            with self.assertRaisesRegex(ValueError, "trusted manifest"):
                verify_assets("0.2.0", assets, checksums)

    def test_offline_smoke_requires_cached_maven(self):
        scratch = Path(__file__).resolve().parents[1] / ".tools"
        scratch.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=scratch) as directory:
            source = Path(directory)
            properties = source / ".mvn/wrapper/maven-wrapper.properties"
            properties.parent.mkdir(parents=True)
            properties.write_text("distributionUrl=https://example.test/apache-maven-3.9.0-bin.zip\n", encoding="ascii")
            with self.assertRaisesRegex(ValueError, "cached copy"):
                maven_command(source, source / "repository", offline=True)

    def test_rejects_invalid_zip_members(self):
        for names in (("LICENSE", "LICENSE"), ("LICENSE", "../escape"), ("LICENSE", "other")):
            with self.subTest(names=names), warnings.catch_warnings():
                warnings.simplefilter("ignore", UserWarning)
                content = BytesIO()
                with ZipFile(content, "w") as archive:
                    for name in names:
                        archive.writestr(name, b"")
                with ZipFile(content) as archive, self.assertRaises(ValueError):
                    verifier["check_zip"](archive, {"LICENSE"})

    def test_rejects_compiler_zip_missing_reviewed_notice(self):
        content = BytesIO()
        with ZipFile(content, "w") as archive:
            for name in ("compiler.jar", "LICENSE", "THIRD-PARTY.txt", "third-party/unrelated.txt"):
                archive.writestr(name, b"")
        with ZipFile(content) as archive, self.assertRaisesRegex(ValueError, "expected release layout"):
            verifier["check_compiler_notices"](archive, "compiler.jar")


def source_probe_check():
    """Opt-in real source-build check of probe code; not installed-package qualification."""
    import os
    import subprocess
    from xml.etree import ElementTree
    root = Path(__file__).resolve().parents[1]
    assert "JAVA_SMOKE" in verifier and "NODE_SMOKE" in verifier, "Missing consumer probes"
    report = ElementTree.parse(root / "runtime-java/target/surefire-reports/TEST-dev.keir.runtime.PublicScenarioTest.xml")
    classpath = next(row.attrib["value"] for row in report.findall("./properties/property") if row.get("name") == "java.class.path")
    jars = [str(root / "runtime-java/target/keir-runtime-java-0.1.0-SNAPSHOT.jar"),
            *(part for part in classpath.split(os.pathsep) if part.endswith(".jar"))]
    with tempfile.TemporaryDirectory() as directory:
        work = Path(directory)
        assert not work.resolve().is_relative_to(root.resolve())
        cases = verifier["core_smoke_inputs"](root, root / "compiler-java/target/keir-compiler-java-0.1.0-SNAPSHOT-cli.jar", work)
        core_count = len(cases)
        fixture = root / "conformance/core"
        source = json.loads((fixture / "source-guarded-result.json").read_bytes())
        fields = source["return"]["record"]
        types = {"at": "Timestamp", "enabled": "Boolean", "flag": "Boolean", "message": "String", "state": "RecordState"}
        for field in sorted(types):
            name = "bound" + field[0].upper() + field[1:]
            source["steps"].append({"id": name, "let": fields[field]})
            fields[field] = {"cel": name}
        source_path = work / "scalar-bindings-source.json"
        source_path.write_text(json.dumps(source, ensure_ascii=False, sort_keys=True, separators=(",", ":")), encoding="utf-8")
        compiled = subprocess.run(["java", "-jar", str(root / "compiler-java/target/keir-compiler-java-0.1.0-SNAPSHOT-cli.jar"),
                                   str(source_path), str(fixture / "dcm-guarded-result.json")],
                                  cwd=work, capture_output=True, timeout=45)
        assert compiled.returncode == 0, compiled.stderr
        artifact = json.loads(compiled.stdout)
        assert len(artifact["steps"]) == 8 and artifact["compiler"] == verifier["COMPILER"]
        for field, kind in types.items():
            name = "bound" + field[0].upper() + field[1:]
            assert next(step["resultType"] for step in artifact["steps"] if step["id"] == name) == kind
        artifact_path = work / "scalar-bindings-artifact.json"; artifact_path.write_bytes(compiled.stdout)
        for name in ("true", "false"):
            scenario = json.loads((fixture / f"scenarios/guarded-result/{name}.json").read_bytes())
            trace = scenario["expect"]["outcome"]["trace"][:-2]
            for step in source["steps"][3:]:
                for event in ("STEP_START", "VALUE_BOUND"):
                    trace.append({"sequence": len(trace), "event": event, "step": step["id"]})
            for event in ("RETURNED", "TERMINATED"):
                trace.append({"sequence": len(trace), "event": event})
            scenario["expect"]["outcome"]["trace"] = trace
            cases.append({**cases[0], "artifact": str(artifact_path), "scenario": scenario})
        numbers = str(root / "conformance/numeric-values.json")
        manifest = work / "cases.json"; manifest.write_text(json.dumps(cases), encoding="utf-8")
        java = work / "PackageSmoke.java"; java.write_text(verifier["JAVA_SMOKE"], encoding="utf-8")
        node = work / "smoke.mjs"
        node.write_text(verifier["NODE_SMOKE"].replace("'@keir/runtime-node'", repr((root / "runtime-node/src/index.js").as_uri())), encoding="utf-8")
        outcomes = []
        commands = (["java", "-cp", os.pathsep.join(jars), str(java), str(manifest), numbers], ["node", str(node), str(manifest), numbers])
        for args in commands:
            result = subprocess.run(args, cwd=work, capture_output=True, text=True, timeout=45)
            assert result.returncode == 0, result.stderr
            rows = [json.loads(line) for line in result.stdout.splitlines()]
            assert rows == [row["scenario"]["expect"]["outcome"] for row in cases]
            outcomes.append(rows)
        assert outcomes[0] == outcomes[1] and len(outcomes[0]) == core_count + 2
        cases[0]["scenario"]["expect"]["outcome"]["classification"] = "WRONG"
        manifest.write_text(json.dumps(cases), encoding="utf-8")
        for args in commands:
            assert subprocess.run(args, cwd=work, capture_output=True, timeout=45).returncode != 0
        print(f"Source-build probes matched {len(outcomes[0])} complete outcomes per runtime and rejected wrong expectations; packages remain unqualified.")


if __name__ == "__main__":
    import sys
    if sys.argv[1:] == ["--source-probes"]:
        source_probe_check()
    else:
        unittest.main()
