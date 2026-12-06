package dev.keir.runtime;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.nio.charset.StandardCharsets;
import java.util.stream.IntStream;
import static dev.keir.runtime.RuntimeData.*;

/** Runs against either source classes or just the distributed runtime and its dependencies. */
class MiniAppSmoke {
    public static void main(String[] args) throws Exception {
        var fixtures = Path.of(args[0]);
        admitsCompleteExactBundle(fixtures);
        comparesOrderedHostObservations(fixtures);
        System.out.println("Java mini-app admission and observation vectors passed.");
    }

    static void admitsCompleteExactBundle(Path fixtures) throws Exception {
        var admission = map(fixture(fixtures).get("admission"), "");
        var manifest = map(admission.get("manifest"), "");
        var artifacts = new LinkedHashMap<String, byte[]>();
        var models = new LinkedHashMap<String, KeirRuntime.BoundModel>();
        for (var entry : Map.of("BeforeOperation", "guard", "InventoryArrived", "inventory").entrySet()) {
            var bytes = Files.readAllBytes(fixtures.resolve("keir-3/dcm-" + entry.getValue() + ".json"));
            var dcm = map(parseJson(bytes, 32_000), "");
            var implementations = new LinkedHashMap<String, KeirRuntime.BoundEffectAdapter>();
            String keyType = (String) map(dcm.get("hostKey"), "").get("type");
            map(dcm.get("capabilities"), "").forEach((id, capability) -> implementations.put(id,
                new KeirRuntime.BoundEffectAdapter((String) map(capability, "").get("version"), "simulation", keyType,
                    (args, actor, remaining, context) -> { throw new AssertionError("Admission must not dispatch"); })));
            var bound = KeirRuntime.bindModel(bytes, implementations);
            if (!bound.succeeded()) throw new AssertionError(bound.diagnostic());
            models.put(entry.getKey(), bound.boundModel());
            artifacts.put(entry.getKey(), Files.readAllBytes(fixtures.resolve("keir-3/artifact-" + entry.getValue() + ".json")));
        }
        byte[] encoded = canonical(manifest);
        var bundle = MiniApp.prepare(encoded, artifacts, models);
        assertEquals(admission.get("bundleDigest"), bundle.bundleDigest(), "bundle digest");
        assertEquals(artifacts.keySet(), bundle.hooks().keySet(), "prepared hooks");
        rejects("wrong artifact", () -> MiniApp.prepare(encoded,
            Map.of("BeforeOperation", artifacts.get("InventoryArrived"), "InventoryArrived", artifacts.get("InventoryArrived")), models));
        rejects("wrong model", () -> MiniApp.prepare(encoded, artifacts,
            Map.of("BeforeOperation", models.get("InventoryArrived"), "InventoryArrived", models.get("InventoryArrived"))));
        rejects("missing artifact", () -> MiniApp.prepare(encoded,
            Map.of("BeforeOperation", artifacts.get("BeforeOperation")), models));
        byte[] duplicate = new String(encoded, StandardCharsets.UTF_8)
            .replace("\"BeforeOperation\":", "\"BeforeOperation\":\"duplicate\",\"BeforeOperation\":")
            .getBytes(StandardCharsets.UTF_8);
        rejects("duplicate key", () -> MiniApp.prepare(duplicate, artifacts, models));
        byte[] wrongHook = canonical(Map.of("format", manifest.get("format"),
            "hooks", Map.of("Other", map(manifest.get("hooks"), "").get("BeforeOperation"))));
        rejects("wrong hook", () -> MiniApp.prepare(wrongHook,
            Map.of("Other", artifacts.get("BeforeOperation")), Map.of("Other", models.get("BeforeOperation"))));
        byte[] prototype = canonical(Map.of("format", "keir-mini-app-prototype/1", "hooks", manifest.get("hooks")));
        rejects("prototype format", () -> MiniApp.prepare(prototype, artifacts, models));
    }

    static void comparesOrderedHostObservations(Path fixtures) throws Exception {
        var fixture = fixture(fixtures);
        var expected = map(fixture.get("expected"), "");
        for (var raw : list(fixture.get("vectors"), "")) {
            var vector = map(raw, "");
            var observed = new LinkedHashMap<>(expected);
            observed.put("rows", vector.get("rows"));
            var caseExpected = new LinkedHashMap<>(expected);
            caseExpected.put("rows", vector.getOrDefault("expectedRows", expected.get("rows")));
            var result = MiniApp.compare(caseExpected, observed);
            String name = (String) vector.get("name");
            assertEquals(vector.get("status"), result.status(), name);
            assertEquals(vector.containsKey("row") ? ((Number) vector.get("row")).intValue() : null, result.row(), name);
        }
        var foreign = new LinkedHashMap<>(expected);
        foreign.put("caseDigest", expected.get("bundleDigest"));
        assertEquals("REJECT", MiniApp.compare(expected, foreign).status(), "foreign case");
        foreign.put("caseDigest", expected.get("caseDigest"));
        foreign.put("bundleDigest", expected.get("caseDigest"));
        assertEquals("REJECT", MiniApp.compare(expected, foreign).status(), "foreign bundle");
        for (int count : List.of(64, 65)) {
            var rows = IntStream.range(0, count).mapToObj(i -> Map.of("step", "step" + i, "facts", Map.of("ok", true))).toList();
            var actual = rows.stream().map(row -> Map.of("step", row.get("step"), "facts", row.get("facts"), "state", "KNOWN")).toList();
            assertEquals(count == 64 ? "PASS" : "REJECT",
                    MiniApp.compare(withRows(expected, rows), withRows(expected, actual)).status(), "row limit: " + count);
        }
        var tooLarge = withRows(expected, List.of(Map.of("step", "first", "facts", Map.of("text", "a".repeat(32_000)))));
        assertEquals("REJECT", MiniApp.compare(tooLarge, expected).status(), "byte limit");
    }

    private static Map<String, Object> fixture(Path fixtures) throws Exception {
        return map(parseJson(Files.readAllBytes(fixtures.resolve("mini-app/observations.json")), 32_000), "");
    }

    private static Map<String, Object> withRows(Map<String, Object> evidence, List<?> rows) {
        return Map.of("bundleDigest", evidence.get("bundleDigest"), "caseDigest", evidence.get("caseDigest"), "rows", rows);
    }

    private static void assertEquals(Object expected, Object actual, String check) {
        if (!Objects.equals(expected, actual))
            throw new AssertionError(check + ": expected " + expected + ", got " + actual);
    }

    private static void rejects(String check, Runnable admission) {
        try {
            admission.run();
        } catch (RuntimeException rejected) {
            return;
        }
        throw new AssertionError("Admission accepted " + check);
    }
}
