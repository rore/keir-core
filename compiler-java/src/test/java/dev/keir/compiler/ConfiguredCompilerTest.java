package dev.keir.compiler;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ConfiguredCompilerTest {
    private static final KeirCompiler COMPILER=new KeirCompiler();
    private static final KeirCompiler.Environment ENV=KeirCompiler.Environment.supported();

    @Test void emitsExactConfiguredArtifacts() throws Exception {
        for (String hook : List.of("review","summary")) {
            var result=COMPILER.compile(file(hook+"-source"),file("dcm"),ENV);
            assertTrue(result.succeeded(),result.diagnostics().toString());
            assertArrayEquals(file(hook+"-artifact"),result.artifact());
        }
    }

    @Test void rejectsInvalidDefaultsAndReservesParamsOnlyForConfiguredSource() throws Exception {
        var source=object(StrictData.parse(file("review-source"),"/source"));
        var params=object(source.get("params"));
        var defaults=object(params.get("defaults"));
        defaults.put("mode","unknown");
        assertFalse(COMPILER.compile(StrictData.canonical(source),file("dcm"),ENV).succeeded());
        defaults.put("mode","exclude");
        source.put("steps",List.of(Map.of("id","params","let",Map.of("literal",true))));
        assertEquals("DATAFLOW_UNAVAILABLE",COMPILER.compile(StrictData.canonical(source),file("dcm"),ENV)
                .diagnostics().getFirst().code());

        var legacy=Path.of("..","conformance","keir-4","evaluation");
        var old=object(StrictData.parse(Files.readAllBytes(legacy.resolve("local-source.json")),"/source"));
        old.put("steps",List.of(Map.of("id","params","let",Map.of("literal",true))));
        old.put("return",Map.of("record",Map.of("show",Map.of("cel","params"))));
        var retained=COMPILER.compile(StrictData.canonical(old),Files.readAllBytes(legacy.resolve("dcm.json")),ENV);
        assertTrue(retained.succeeded(),retained.diagnostics().toString());
    }

    @Test void modelAloneDecidesWhetherTheCurrentFormatHasSettings() throws Exception {
        var directory = Path.of("..", "conformance", "keir-6");
        byte[] plainModel = Files.readAllBytes(directory.resolve("plain-dcm.json"));
        byte[] plainSource = Files.readAllBytes(directory.resolve("plain.keir.json"));
        var compiled = COMPILER.compile(plainSource, plainModel, ENV);
        assertTrue(compiled.succeeded(), compiled.diagnostics().toString());
        assertArrayEquals(Files.readAllBytes(directory.resolve("plain-artifact.json")), compiled.artifact());

        byte[] textModel = Files.readAllBytes(directory.resolve("text-dcm.json"));
        var plain = object(StrictData.parse(plainSource, "/source"));
        var text = object(StrictData.parse(Files.readAllBytes(directory.resolve("text.keir.json")), "/source"));
        plain.put("params", text.remove("params"));
        assertRejected("TYPE_MISMATCH", "/source/params", plain, plainModel);
        assertRejected("TYPE_MISMATCH", "/source/params", text, textModel);
        assertFalse(COMPILER.compile(withNullParams(plainSource, "\"steps\":"), plainModel, ENV).succeeded());
        assertFalse(COMPILER.compile(plainSource, withNullParams(plainModel, "\"types\":"), ENV).succeeded());
    }

    @Test void aRuleWithoutSettingsKeepsItsMeaningInTheCurrentFormat() throws Exception {
        var directory = Path.of("..", "conformance", "keir-4", "evaluation");
        var model = object(StrictData.parse(Files.readAllBytes(directory.resolve("dcm.json")), "/dcm"));
        byte[] earlierModel = StrictData.canonical(model);
        model.put("format", "keir-dcm/6");
        for (String name : List.of("source", "local-source", "sibling-source")) {
            var source = object(StrictData.parse(Files.readAllBytes(directory.resolve(name + ".json")), "/source"));
            var before = COMPILER.compile(StrictData.canonical(source), earlierModel, ENV);
            source.put("language", "keir/5");
            object(source.get("domain")).put("fingerprint", StrictData.digest(model));
            var after = COMPILER.compile(StrictData.canonical(source), StrictData.canonical(model), ENV);
            assertTrue(before.succeeded() && after.succeeded(), name + after.diagnostics());
            assertEquals(plan(before), plan(after), name);
        }
    }

    private static byte[] withNullParams(byte[] document, String before) {
        return new String(document, java.nio.charset.StandardCharsets.UTF_8).replace(before, "\"params\": null, " + before)
                .getBytes(java.nio.charset.StandardCharsets.UTF_8);
    }

    private static Map<String,Object> plan(KeirCompiler.Compilation compiled) throws Exception {
        var artifact = object(StrictData.parse(compiled.artifact(), "/artifact"));
        artifact.keySet().removeAll(List.of("format", "compiler", "modelRef", "sourceDigest"));
        return artifact;
    }

    private static void assertRejected(String code, String path, Map<String,Object> source, byte[] model) throws Exception {
        var diagnostic = COMPILER.compile(StrictData.canonical(source), model, ENV).diagnostics().getFirst();
        assertEquals(List.of(code, path), List.of(diagnostic.code(), diagnostic.path()));
    }

    @Test void emitsExactTextArtifactAndChargesAllBranches() throws Exception {
        var directory = Path.of("..", "conformance", "keir-6");
        byte[] dcm = Files.readAllBytes(directory.resolve("text-dcm.json"));
        byte[] sourceBytes = Files.readAllBytes(directory.resolve("text.keir.json"));
        var compiled = COMPILER.compile(sourceBytes, dcm, ENV);
        assertTrue(compiled.succeeded(), compiled.diagnostics().toString());
        assertArrayEquals(Files.readAllBytes(directory.resolve("text-artifact.json")), compiled.artifact());

        var source = object(StrictData.parse(sourceBytes, "/source"));
        String match = "matchesAny(input.text, params.terms, params.mode, params.ignoreCase)";
        var originalSteps = source.get("steps");
        source.put("steps", List.of(Map.of("id", "matched", "let", Map.of("cel", match.replace("params.mode", "input.needle")))));
        assertEquals("TYPE_MISMATCH", COMPILER.compile(StrictData.canonical(source), dcm, ENV).diagnostics().getFirst().code());
        source.put("steps", originalSteps);
        source.put("return", Map.of("record", Map.of("match", Map.of("cel", "matched"),
                "literal", Map.of("cel", "false && " + match))));
        assertTrue(COMPILER.compile(StrictData.canonical(source), dcm, ENV).succeeded());
        source.put("return", Map.of("record", Map.of("match", Map.of("cel", "matched"),
                "literal", Map.of("cel", "false && " + match + " && contains(input.text, input.needle)"))));
        assertEquals("BUDGET_EXCEEDED", COMPILER.compile(StrictData.canonical(source), dcm, ENV)
                .diagnostics().getFirst().code());

        source.put("language", "keir/4");
        assertEquals("PROFILE_UNSUPPORTED", COMPILER.compile(StrictData.canonical(source), dcm, ENV)
                .diagnostics().getFirst().code());
    }

    private static byte[] file(String name) throws Exception {
        return Files.readAllBytes(Path.of("..","conformance","keir-5","configured",name+".json"));
    }

    @SuppressWarnings("unchecked")
    private static Map<String,Object> object(Object value) { return (Map<String,Object>)value; }
}
