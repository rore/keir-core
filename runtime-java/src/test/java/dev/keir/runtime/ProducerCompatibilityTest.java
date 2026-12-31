package dev.keir.runtime;

import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static dev.keir.runtime.RuntimeData.*;

class ProducerCompatibilityTest {
    private record Case(String model, String artifact, String scenario, List<String> calls) {}
    private static final List<Case> CASES = List.of(
            new Case("dcm.json", "artifact.json", "main/normal", List.of("tasks.get", "tasks.create")),
            new Case("dcm-guard.json", "artifact-guard-input.json", "guard-input/guard-input-allow", List.of()));
    private static byte[] read(String name) throws Exception {
        try (var stream = ProducerCompatibilityTest.class.getResourceAsStream("/core/" + name)) {
            assertNotNull(stream, name); return stream.readAllBytes();
        }
    }
    private static KeirRuntime.BoundModel bind(Case row, Object key, List<String> calls) throws Exception {
        byte[] bytes = read(row.model()); var model = map(parseCanonical(bytes), "");
        String keyType = (String)map(model.get("hostKey"), "").get("type");
        var implementations = new LinkedHashMap<String,KeirRuntime.BoundEffectAdapter>();
        for (var entry : map(model.get("capabilities"), "").entrySet()) {
            String id = entry.getKey(), version = (String)map(entry.getValue(), "").get("version");
            implementations.put(id, new KeirRuntime.BoundEffectAdapter(version, "simulation", keyType, (args, bindings, remaining, context) -> {
                assertSame(key, context.requestKey()); calls.add(id);
                if (id.equals("tasks.get")) return CompletableFuture.completedFuture(Map.of("kind", "SUCCESS", "value",
                        Map.of("id", "task1", "projectId", "project1", "status", "COMPLETED")));
                assertEquals("tasks.create", id);
                return CompletableFuture.completedFuture(Map.of("kind", "SUCCESS", "value", Map.of("id", "task2"), "effect", "CONFIRMED"));
            }));
        }
        var binding = KeirRuntime.bindModel(bytes, implementations); assertTrue(binding.succeeded(), () -> String.valueOf(binding.diagnostic()));
        return binding.boundModel();
    }
    @Test void theExactProducerExecutesEventAndDecisionBytes() throws Exception {
        for (Case row : CASES) {
            byte[] artifact = read(row.artifact());
            assertEquals("keir-compiler-java/0.9.0", map(parseCanonical(artifact), "").get("compiler"));
            Object key = new Object(); var calls = new ArrayList<String>(); var bound = bind(row, key, calls);
            var preparation = KeirRuntime.prepareProgram(artifact, bound);
            assertTrue(preparation.succeeded(), () -> String.valueOf(preparation.diagnostic()));
            var scenario = map(parseScenario(read("scenarios/" + row.scenario() + ".json")), "");
            var invocation = new KeirRuntime.BoundEffectInvocation(row.calls().isEmpty() ? Map.of() : Map.of("actorId", "user1"),
                    new KeirRuntime.Deadline(() -> 0, 1000), key, Map.of("id", "event1", "source", "task1"));
            var outcome = KeirRuntime.invokeBoundEffectProgram(preparation.prepared(), map(scenario.get("given"), "").get("input"), invocation)
                    .toCompletableFuture().get(3, TimeUnit.SECONDS);
            assertArrayEquals(canonical(map(scenario.get("expect"), "").get("outcome")), outcome.toJson()); assertEquals(row.calls(), calls);
        }
    }
    @Test void everyOtherProducerAndFormatFailsBeforeDispatch() throws Exception {
        for (Case row : CASES) {
            var calls = new ArrayList<String>(); var bound = bind(row, new Object(), calls);
            for (String version : List.of("0.8.0", "0.9.1", "0.9.0-preview", "0.9.00", "0.10.0", "0.2.0"))
                rejected(row, bound, artifact -> artifact.put("compiler", "keir-compiler-java/" + version), "PIN_MISMATCH", "/artifact/compiler");
            for (int format : new int[]{1, 2, 3, 4, 5, 7})
                rejected(row, bound, artifact -> artifact.put("format", "keir-artifact/" + format), "ARTIFACT_INVALID", "/artifact/format");
            rejected(row, bound, artifact -> map(artifact.get("modelRef"), "").put("format", "keir-dcm/5"), "ARTIFACT_INVALID", "/artifact/modelRef");
            rejected(row, bound, artifact -> map(artifact.get("modelRef"), "").put("descriptorRecipe", "keir-record-descriptors/2"),
                    "ARTIFACT_INVALID", "/artifact/modelRef");
            for (int format : new int[]{1, 2, 3, 4, 5, 7}) {
                var model = map(parseCanonical(read(row.model())), ""); model.put("format", "keir-dcm/" + format);
                var binding = KeirRuntime.bindModel(canonical(model), Map.of());
                assertFalse(binding.succeeded()); assertEquals("ADMISSION_INVALID", binding.diagnostic().code());
            }
            assertTrue(calls.isEmpty());
        }
    }
    private static void rejected(Case row, KeirRuntime.BoundModel bound, java.util.function.Consumer<Map<String,Object>> change,
                                 String code, String path) throws Exception {
        var artifact = map(parseCanonical(read(row.artifact())), ""); change.accept(artifact);
        var result = KeirRuntime.prepareProgram(canonical(artifact), bound);
        assertFalse(result.succeeded()); assertNull(result.prepared());
        assertEquals(List.of(code, path), List.of(result.diagnostic().code(), result.diagnostic().path()));
    }
}
