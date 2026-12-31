package dev.keir.runtime;

import dev.cel.expr.CheckedExpr;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import static dev.keir.runtime.RuntimeData.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

class ReviewTextTest {
    private static byte[] file(String name) throws Exception {
        return Files.readAllBytes(Path.of("..", "conformance", "keir-6", name));
    }

    @Test void compiledTextArtifactMatchesSharedCases() throws Exception {
        var binding = KeirRuntime.bindModel(file("text-dcm.json"), Map.of());
        assertTrue(binding.succeeded(), String.valueOf(binding.diagnostic()));
        byte[] artifact = file("text-artifact.json");
        var context = new KeirRuntime.BoundEffectInvocation(Map.of(), new KeirRuntime.Deadline(() -> 0, 1000),
                new Object(), Map.of("id", "request", "source", "item"));
        for (Object raw : list(parseJson(file("text-cases.json"), 65_536), "")) {
            var row = map(raw, "");
            String id = (String) row.get("id");
            var prepared = KeirRuntime.prepareProgram(artifact, binding.boundModel(),
                    Map.of("terms", row.get("terms"), "mode", row.get("mode"), "ignoreCase", row.get("ignoreCase")));
            assertTrue(prepared.succeeded(), id + ": " + prepared.diagnostic());
            String text = ((String) row.get("text")).repeat(((Number) row.getOrDefault("repeat", 1)).intValue());
            var outcome = KeirRuntime.invokeBoundEffectProgram(prepared.prepared(), Map.of("text", text, "needle", row.get("needle")), context)
                    .toCompletableFuture().join();
            var result = map(parseJson(outcome.toJson(), 65_536), "");
            assertEquals(List.of(), result.get("effects"), id);
            if (row.containsKey("error")) assertEquals(row.get("error"), map(result.get("error"), "").get("code"), id);
            else {
                assertEquals("COMPLETED", result.get("classification"), id);
                assertEquals(Map.of("match", row.get("match"), "literal", row.get("literal")), result.get("result"), id);
            }
        }
    }

    @Test void artifactAdmissionVerifiesProducerOverloadAndAggregateCharge() throws Exception {
        var binding = KeirRuntime.bindModel(file("text-dcm.json"), Map.of());
        var params = Map.of("terms", List.of(), "mode", "WHOLE_WORD", "ignoreCase", false);
        var document = map(parseJson(file("text-artifact.json"), 65_536), "");
        document.put("compiler", "keir-compiler-java/0.7.0");
        assertEquals("PIN_MISMATCH", KeirRuntime.prepareProgram(canonical(document), binding.boundModel(), params).diagnostic().code());
        document.put("compiler", "keir-compiler-java/0.8.0");
        var expressions = map(document.get("expressions"), "");
        var first = map(expressions.get("e0"), "");
        String base64 = (String) first.get("checked");
        var checked = CheckedExpr.parseFrom(Base64.getDecoder().decode(base64));
        long call = checked.getExpr().getId();
        var forged = checked.toBuilder().putReferenceMap(call, checked.getReferenceMapOrThrow(call).toBuilder()
                .clearOverloadId().addOverloadId("keir_text_contains").build()).build();
        first.put("checked", Base64.getEncoder().encodeToString(forged.toByteArray()));
        assertEquals("ARTIFACT_INVALID", KeirRuntime.prepareProgram(canonical(document), binding.boundModel(), params).diagnostic().code());
        first.put("checked", base64);
        map(expressions.get("e1"), "").put("checked", base64);
        var exact = KeirRuntime.prepareProgram(canonical(document), binding.boundModel(), params);
        assertTrue(exact.succeeded(), String.valueOf(exact.diagnostic()));
        map(expressions.get("e2"), "").put("checked", base64);
        assertEquals("BUDGET_EXCEEDED", KeirRuntime.prepareProgram(canonical(document), binding.boundModel(), params).diagnostic().code());
    }

    @Test void ruleWithoutSettingsRunsInTheCurrentFormatAndNeverAcceptsAny() throws Exception {
        byte[] plain = file("plain-artifact.json"), text = file("text-artifact.json");
        var bound = KeirRuntime.bindModel(file("plain-dcm.json"), Map.of()).boundModel();
        var configured = KeirRuntime.bindModel(file("text-dcm.json"), Map.of()).boundModel();
        var prepared = KeirRuntime.prepareProgram(plain, bound);
        assertTrue(prepared.succeeded(), String.valueOf(prepared.diagnostic()));
        assertNull(prepared.configDigest());
        var context = new KeirRuntime.BoundEffectInvocation(Map.of(), new KeirRuntime.Deadline(() -> 0, 1000),
                new Object(), Map.of("id", "request", "source", "item"));
        var outcome = KeirRuntime.invokeBoundEffectProgram(prepared.prepared(),
                Map.of("text", "one proposal", "needle", "proposal", "count", "41"), context).toCompletableFuture().join();
        assertEquals(Map.of("match", true, "next", "42"), map(parseJson(outcome.toJson(), 65_536), "").get("result"));

        var settings = Map.of("terms", List.of(), "mode", "WHOLE_WORD", "ignoreCase", false);
        for (Object supplied : Arrays.asList(settings, Map.of(), null))
            assertEquals("ADMISSION_INVALID", KeirRuntime.prepareProgram(plain, bound, supplied).diagnostic().code());
        var stray = map(parseJson(plain, 65_536), "");
        var missing = map(parseJson(text, 65_536), "");
        stray.put("params", missing.remove("params"));
        assertEquals("ARTIFACT_INVALID", KeirRuntime.prepareProgram(canonical(stray), bound).diagnostic().code());
        assertEquals("ARTIFACT_INVALID", KeirRuntime.prepareProgram(canonical(missing), configured, settings).diagnostic().code());
        assertEquals("ADMISSION_INVALID", KeirRuntime.prepareProgram(text, configured).diagnostic().code());
        assertEquals("ARTIFACT_INVALID", KeirRuntime.prepareProgram(plain, configured, settings).diagnostic().code());
        String emptyName = new String(file("plain-dcm.json"), java.nio.charset.StandardCharsets.UTF_8)
                .replace("\"types\":", "\"params\": null, \"types\":");
        assertFalse(KeirRuntime.bindModel(emptyName.getBytes(java.nio.charset.StandardCharsets.UTF_8), Map.of()).succeeded());
    }

    @Test void pinnedUnicodeNfcPassesCompleteNormalizationCorpus() throws Exception {
        String path = System.getenv("KEIR_UNICODE_NORMALIZATION_TEST");
        assumeTrue(path != null, "Set KEIR_UNICODE_NORMALIZATION_TEST to the pinned Unicode 15.1.0 corpus.");
        int rows = 0;
        for (String line : Files.readAllLines(Path.of(path))) {
            String row = line.split("#", 2)[0].trim();
            if (row.isEmpty() || row.startsWith("@")) continue;
            String[] fields = row.split(";");
            String[] columns = Arrays.stream(fields, 0, 5).map(ReviewTextTest::codePoints).toArray(String[]::new);
            for (int i = 0; i < 5; i++) assertEquals(columns[i < 3 ? 1 : 3], ReviewText.normalizeNfc(columns[i]), row);
            rows++;
        }
        assertEquals(19_074, rows);
    }

    private static String codePoints(String field) {
        int[] points = Arrays.stream(field.trim().split(" +")).mapToInt(value -> Integer.parseInt(value, 16)).toArray();
        return new String(points, 0, points.length);
    }
}
