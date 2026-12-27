package dev.keir.compiler;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class EvaluationCompilerTest {
    private static final Path FIXTURE = Path.of("..", "conformance", "keir-4", "evaluation");
    private final KeirCompiler compiler = new KeirCompiler();

    @Test void compilesEvaluationAndItsSiblingWithTheNewProducer() throws Exception {
        byte[] model = bytes("dcm.json");
        for (String prefix : List.of("", "local-", "sibling-")) {
            var result = compile(bytes(prefix + "source.json"), model);
            assertTrue(result.succeeded(), result.diagnostics().toString());
            assertArrayEquals(bytes(prefix + "artifact.json"), result.artifact());
            assertEquals("keir-compiler-java/0.6.0", object(result.artifact()).get("compiler"));
        }
        var stock = Path.of("..", "examples", "numeric", "stock");
        assertArrayEquals(Files.readAllBytes(stock.resolve("artifact.json")),
                compile(Files.readAllBytes(stock.resolve("source.json")), Files.readAllBytes(stock.resolve("dcm.json"))).artifact());
    }

    @Test void rejectsMixedLifecyclesAndNonzeroGrantEvenWhenCompilingASibling() throws Exception {
        String model = Files.readString(FIXTURE.resolve("dcm.json"));
        for (String invalid : List.of(model.replace("\"ON_READ\"", "\"BEFORE_COMMIT\""),
                model.replace("\"EVALUATION\"", "\"EVENT_REPORT\""),
                model.replace("\"REQUEST\"", "\"EVENT\""),
                model.replace("\"keir-dcm/4\"", "\"keir-dcm/3\""),
                model.replace("\"placement\": \"ON_READ\"", "\"placement\": \"ON_READ\", \"effectGrant\": 1"))) {
            assertCode("DCM_INVALID", compile(bytes("sibling-source.json"),
                    invalid.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        }
    }

    @Test void rejectsEvenFalseGuardedWritesAndReadsBeyondTheDeclaredLimit() throws Exception {
        var write = object(bytes("sibling-source.json"));
        write.put("entrypoint", "Review");
        assertCode("ENTRY_GRANT_DENIED", compile(StrictData.canonical(write), bytes("dcm.json")));
        var read = object(bytes("source.json"));
        var first = Map.of("id", "first", "call", "review.get", "args", Map.of("id", Map.of("cel", "input.id")));
        read.put("steps", List.of(first, ((List<?>) read.get("steps")).getFirst()));
        assertCode("ENTRY_GRANT_DENIED", compile(StrictData.canonical(read), bytes("dcm.json")));
    }

    private KeirCompiler.Compilation compile(byte[] source, byte[] model) {
        return compiler.compile(source, model, KeirCompiler.Environment.supported());
    }

    private static void assertCode(String code, KeirCompiler.Compilation result) {
        assertFalse(result.succeeded());
        assertEquals(code, result.diagnostics().getFirst().code(), result.diagnostics().toString());
    }

    private static byte[] bytes(String name) throws Exception {
        return Files.readAllBytes(FIXTURE.resolve(name));
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> object(byte[] json) {
        return (Map<String, Object>) StrictData.parse(json, "");
    }
}
