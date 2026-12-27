package dev.keir.runtime;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;

import static dev.keir.runtime.RuntimeData.*;
import static org.junit.jupiter.api.Assertions.*;

class EvaluationTest {
    private static final Path FIXTURE = Path.of("..", "conformance", "keir-4", "evaluation");
    private static final String KEY_TYPE = "example.ReviewKey";

    @Test void runsSharedReadOnlyOutcomes() throws Exception {
        for (Object raw : list(object(bytes("cases.json")).get("cases"), "")) {
            var row = map(raw, "");
            var id = (String) row.get("id");
            var calls = new AtomicInteger();
            var key = new Object();
            var binding = KeirRuntime.bindModel(bytes("dcm.json"), adapters((args, host, remaining, context) -> {
                calls.incrementAndGet();
                assertEquals(Map.of("id", "item1"), args);
                assertEquals(Map.of("actor", "user1"), host);
                assertEquals(Map.of("id", "request1", "source", "item1"), context.event());
                assertSame(key, context.requestKey());
                assertTrue(remaining > 0 && remaining <= 1000);
                return CompletableFuture.completedFuture(row.get("reply"));
            }));
            assertTrue(binding.succeeded(), String.valueOf(binding.diagnostic()));
            var preparation = KeirRuntime.prepareProgram(bytes("artifact.json"), binding.boundModel());
            assertTrue(preparation.succeeded(), String.valueOf(preparation.diagnostic()));
            var invocation = new KeirRuntime.BoundEffectInvocation(
                    id.equals("missing-actor") ? Map.of() : Map.of("actor", "user1"),
                    new KeirRuntime.Deadline(() -> 10, id.equals("expired") ? 10 : 1010), key,
                    Map.of("id", "request1", "source", id.equals("invalid-event-source") ? true : "item1"));
            var outcome = KeirRuntime.invokeBoundEffectProgram(preparation.prepared(),
                    id.equals("invalid-input") ? Map.of() : Map.of("id", "item1"), invocation).toCompletableFuture().join();
            assertEquals(row.get("classification"), outcome.classification(), id);
            assertEquals(row.get("result"), outcome.result(), id);
            assertEquals(row.get("error"), outcome.error(), id);
            assertTrue(outcome.effects().isEmpty(), id);
            assertEquals(((Number) row.get("calls")).intValue(), calls.get(), id);
            var events = new ArrayList<String>();
            events.add("INVOCATION_START");
            if (calls.get() == 1) events.addAll(java.util.List.of("STEP_START", "CALL_DISPATCHED"));
            if (row.containsKey("result")) events.addAll(java.util.List.of("CALL_SUCCEEDED", "RETURNED"));
            events.add("TERMINATED");
            assertEquals(events, outcome.trace().stream().map(event -> event.get("event")).toList(), id);
        }
    }

    @Test void rejectsMixedProducerAndForgedGuardedWriteBeforeDispatch() throws Exception {
        var adapters = adapters((args, host, remaining, context) -> fail("unexpected read"));
        var model = KeirRuntime.bindModel(bytes("dcm.json"), adapters);
        assertTrue(model.succeeded(), String.valueOf(model.diagnostic()));
        for (String file : java.util.List.of("artifact.json", "sibling-artifact.json")) {
            assertTrue(KeirRuntime.prepareProgram(bytes(file), model.boundModel()).succeeded(), file);
            var old = object(bytes(file));
            old.put("compiler", "keir-compiler-java/0.5.0");
            assertEquals("PIN_MISMATCH", KeirRuntime.prepareProgram(canonical(old), model.boundModel()).diagnostic().code());
        }
        var forged = object(bytes("sibling-artifact.json"));
        forged.put("entrypoint", "Review");
        assertEquals("ENTRY_GRANT_DENIED", KeirRuntime.prepareProgram(canonical(forged), model.boundModel()).diagnostic().code());
        var repeated = object(bytes("artifact.json"));
        var first = new java.util.LinkedHashMap<>(map(list(repeated.get("steps"), "").getFirst(), ""));
        first.put("id", "first");
        repeated.put("steps", java.util.List.of(first, list(repeated.get("steps"), "").getFirst()));
        assertEquals("ENTRY_GRANT_DENIED", KeirRuntime.prepareProgram(canonical(repeated), model.boundModel()).diagnostic().code());

        var withoutCalls = KeirRuntime.prepareProgram(bytes("local-artifact.json"), model.boundModel());
        assertTrue(withoutCalls.succeeded(), String.valueOf(withoutCalls.diagnostic()));
        var local = KeirRuntime.invokeBoundEffectProgram(withoutCalls.prepared(), Map.of("id", "item1"),
                new KeirRuntime.BoundEffectInvocation(Map.of(), new KeirRuntime.Deadline(() -> 10, 1010),
                        new Object(), Map.of("id", "request1", "source", "item1"))).toCompletableFuture().join();
        assertEquals("COMPLETED", local.classification());
        assertEquals(Map.of("show", true), local.result());
        assertTrue(local.effects().isEmpty());

        var legacy = Path.of("..", "examples", "numeric", "quote");
        var boundLegacy = KeirRuntime.bindModel(Files.readAllBytes(legacy.resolve("dcm.json")), Map.of());
        assertTrue(boundLegacy.succeeded(), String.valueOf(boundLegacy.diagnostic()));
        var relabeled = object(Files.readAllBytes(legacy.resolve("artifact.json")));
        relabeled.put("compiler", "keir-compiler-java/0.6.0");
        assertEquals("PIN_MISMATCH", KeirRuntime.prepareProgram(canonical(relabeled), boundLegacy.boundModel()).diagnostic().code());

        String dcm = Files.readString(FIXTURE.resolve("dcm.json"));
        for (String invalid : java.util.List.of(dcm.replace("\"ON_READ\"", "\"BEFORE_COMMIT\""),
                dcm.replace("\"keir-dcm/4\"", "\"keir-dcm/3\""),
                dcm.replace("\"placement\": \"ON_READ\"", "\"placement\": \"ON_READ\", \"effectGrant\": 1"))) {
            assertEquals("ADMISSION_INVALID", KeirRuntime.bindModel(invalid.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                    adapters).diagnostic().code());
        }
    }

    private static Map<String, KeirRuntime.BoundEffectAdapter> adapters(KeirRuntime.BoundEffectFunction read) {
        return Map.of("review.get", new KeirRuntime.BoundEffectAdapter("1", "simulation", KEY_TYPE, read),
                "review.set", new KeirRuntime.BoundEffectAdapter("1", "simulation", KEY_TYPE,
                        (args, host, remaining, context) -> fail("unexpected write")));
    }

    private static byte[] bytes(String name) throws Exception {
        return Files.readAllBytes(FIXTURE.resolve(name));
    }

    private static Map<String, Object> object(byte[] json) {
        return map(parseJson(json, 65_536), "");
    }
}
