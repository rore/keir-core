import dev.keir.compiler.KeirCompiler;
import dev.keir.runtime.KeirRuntime;
import dev.keir.runtime.KeirRuntime.*;
import dev.keir.runtime.MiniApp;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.NoSuchAlgorithmException;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.LongSupplier;

import static java.util.concurrent.CompletableFuture.completedFuture;

class InventoryFixture {
    private static final String RECEIVE = "InventoryArrived";
    private static final String RELEASE = "BeforeOperation";
    private static final String MARKER = "inventory.adjust";
    private static final String POLICY = "policy.get";

    private record Program(byte[] model, byte[] artifact, String digest) {
        BoundModel bind(Map<String, BoundEffectAdapter> adapters) {
            var binding = KeirRuntime.bindModel(model, adapters);
            check(binding.succeeded(), "Model binding failed: " + binding.diagnostic());
            return binding.boundModel();
        }
    }

    private enum Lot { RECEIVED, MARKED, RELEASED }

    private record Step(String id, String hook, String lot, Map<String, Object> input, Map<String, Object> expect) {}
    private record FixedCase(String digest, String actor, Map<String, Lot> initialLots, List<Step> steps) {}

    public static void main(String[] args) throws Exception {
        check(args.length == 0, "Expected no arguments; run from the Core root");
        var fixedCase = loadCase();
        var expectedRows = fixedCase.steps().stream()
                .map(step -> Map.of("step", step.id(), "facts", step.expect())).toList();
        var receive = compile("receive", "examples/java-host/inventory/receive.json",
                "conformance/keir-3/dcm-inventory.json");
        var release = compile("release", "examples/node-host/pre-operation/source.yaml",
                "examples/node-host/pre-operation/dcm.json");
        byte[] manifest = """
                {"format":"keir-mini-app/1","hooks":{"BeforeOperation":"%s","InventoryArrived":"%s"}}\
                """.formatted(release.digest(), receive.digest()).getBytes(StandardCharsets.UTF_8);
        var artifacts = Map.of(RECEIVE, receive.artifact(), RELEASE, release.artifact());
        var expected = evidence(digest(manifest), fixedCase.digest(), expectedRows);
        var normal = run(receive, release, manifest, artifacts, fixedCase, expected, false);
        var suppressed = run(receive, release, manifest, artifacts, fixedCase, expected, true);
        check(normal.subList(2, normal.size()).equals(suppressed.subList(2, suppressed.size())),
                "Suppressing the marker must leave the unmarked and missing-lot controls unchanged");
        String bundleDigest = (String) expected.get("bundleDigest");
        var refusal = evidence(bundleDigest, fixedCase.digest(), List.of(expectedRows.get(1)));
        var actualRelease = evidence(bundleDigest, fixedCase.digest(), List.of(suppressed.get(1)));
        var releaseVerdict = MiniApp.compare(refusal, actualRelease);
        check(new MiniApp.Verdict("FAIL", 0).equals(releaseVerdict), "Unchanged release.A expectation must fail");
        System.out.println("marker-suppressed release.A only: verdict=FAIL");
    }

    @SuppressWarnings("unchecked")
    private static FixedCase loadCase() throws Exception {
        // Use the same case identity when Git checks the file out with CRLF.
        String text = Files.readString(Path.of("examples/java-host/inventory/case.json")).replace("\r\n", "\n");
        var options = new LoaderOptions();
        options.setAllowDuplicateKeys(false);
        Map<String, Object> data = new Yaml(new SafeConstructor(options)).load(text);
        var lots = new HashMap<String, Lot>();
        ((Map<String, String>) data.get("initialLots")).forEach((lot, state) -> lots.put(lot, Lot.valueOf(state)));
        var steps = ((List<Map<String, Object>>) data.get("steps")).stream()
                .map(step -> new Step((String) step.get("step"), (String) step.get("hook"),
                        (String) step.get("lot"), Map.copyOf((Map<String, Object>) step.get("input")),
                        Map.copyOf((Map<String, Object>) step.get("expect")))).toList();
        return new FixedCase(digest(text.getBytes(StandardCharsets.UTF_8)), (String) data.get("actorId"), Map.copyOf(lots), steps);
    }

    private static String digest(byte[] bytes) throws NoSuchAlgorithmException {
        return "sha256:" + HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
    }

    private static Program compile(String name, String sourcePath, String modelPath) throws Exception {
        byte[] model = Files.readAllBytes(Path.of(modelPath));
        var result = new KeirCompiler().compile(Files.readAllBytes(Path.of(sourcePath)), model,
                KeirCompiler.Environment.supported());
        check(result.succeeded(), name + " compilation failed: " + result.diagnostics());
        byte[] artifact = result.artifact();
        String digest = digest(artifact);
        check(digest.equals(result.artifactDigest()), name + " artifact identity mismatch");
        System.out.printf("%s compiler=%s artifact=%s%n", name, KeirCompiler.IDENTITY, digest);
        return new Program(model, artifact, digest);
    }

    private static Map<String, Object> evidence(String bundleDigest, String caseDigest, List<?> rows) {
        return Map.of("bundleDigest", bundleDigest, "caseDigest", caseDigest, "rows", rows);
    }

    private static List<Map<String, Object>> run(Program receive, Program release, byte[] manifest,
            Map<String, byte[]> artifacts, FixedCase fixedCase, Map<String, Object> expected, boolean suppressMarker) {
        Map<String, Lot> lots = new HashMap<>(fixedCase.initialLots());
        var actorBinding = Map.<String, Object>of("actorId", fixedCase.actor());
        var receiptTimes = new HashMap<String, Object>();
        String inventoryKey = "sample.InventoryRequest/1";
        String operationKey = "sample.OperationKey/1";
        var receiveModel = receive.bind(Map.of(
                "inventory.findOpen", unused(inventoryKey),
                MARKER, new BoundEffectAdapter("1", "simulation", inventoryKey, (args, bindings, ms, context) -> {
                    String lot = (String) context.event().get("source");
                    check(actorBinding.equals(bindings) && ms > 0
                            && Map.of("id", "receive-" + lot, "source", lot).equals(context.event())
                            && Map.of("itemId", lot, "dueAt", receiptTimes.get(lot), "note", "inspection").equals(args)
                            && lots.get(lot) == Lot.RECEIVED, "Marker must target the received lot");
                    if (suppressMarker) {
                        return completedFuture(Map.of("kind", "BUSINESS_REJECTION", "code", "ACCESS_DENIED", "effect", "NONE"));
                    }
                    lots.put(lot, Lot.MARKED);
                    return completedFuture(Map.of("kind", "SUCCESS", "effect", "CONFIRMED", "value", Map.of("itemId", lot)));
                })));
        var releaseModel = release.bind(Map.of(
                "native.write", unused(operationKey),
                POLICY, new BoundEffectAdapter("1", "simulation", operationKey, (args, bindings, ms, context) -> {
                    String lot = (String) context.event().get("source");
                    check(actorBinding.equals(bindings) && ms > 0 && args.isEmpty()
                            && Map.of("id", "release-" + lot, "source", lot).equals(context.event()),
                            "Read must use the release attempt's lot");
                    Lot state = lots.get(lot);
                    if (state == null || state == Lot.RELEASED) {
                        return completedFuture(Map.of("kind", "BUSINESS_REJECTION", "code", "ACCESS_DENIED"));
                    }
                    return completedFuture(Map.of("kind", "SUCCESS", "value", Map.of("restricted", state == Lot.MARKED)));
                })));

        var bundle = MiniApp.prepare(manifest, artifacts, Map.of(RECEIVE, receiveModel, RELEASE, releaseModel));
        check(bundle.bundleDigest().equals(expected.get("bundleDigest")), "Unexpected admitted bundle");
        var rows = new ArrayList<Map<String, Object>>();
        String mode = suppressMarker ? "marker-suppressed" : "normal";
        for (var step : fixedCase.steps()) {
            String lot = step.lot();
            var program = bundle.hooks().get(step.hook());
            String fact, result;
            switch (step.hook()) {
                case RECEIVE -> {
                    check(lots.putIfAbsent(lot, Lot.RECEIVED) == null, "Lot already received: " + lot);
                    receiptTimes.put(lot, step.input().get("occurredAt"));
                    var outcome = invoke(program, "receive", step, actorBinding);
                    fact = "effect";
                    result = markerReceipt(outcome);
                }
                case RELEASE -> {
                    fact = "release";
                    result = release(invoke(program, "release", step, actorBinding), lots, lot);
                }
                default -> throw new IllegalStateException("Unexpected fixture hook: " + step.hook());
            }
            var state = lots.get(lot);
            String nativeState = state == null ? "ABSENT" : state.name();
            rows.add(Map.of("step", step.id(), "state", "KNOWN",
                    "facts", Map.of("lot", lot, "native", nativeState, fact, result)));
            System.out.printf("%s %s: %s=%s, native=%s%n", mode, step.id(), fact, result, nativeState);
        }
        var verdict = MiniApp.compare(expected, evidence(bundle.bundleDigest(), fixedCase.digest(), rows));
        if (suppressMarker) {
            check(new MiniApp.Verdict("FAIL", 0).equals(verdict), "Expected marker mismatch: " + verdict);
            check(rows.get(0).get("facts").equals(Map.of("lot", "A", "native", "RECEIVED", "effect", "NONE"))
                    && rows.get(1).get("facts").equals(Map.of("lot", "A", "native", "RELEASED", "release", "ALLOWED")),
                    "Suppressing the marker must permit native release of A");
        } else {
            check(new MiniApp.Verdict("PASS", null).equals(verdict), "Expected normal case to pass: " + verdict);
        }
        System.out.printf("%s bundle=%s case=%s verdict=%s row=%s%n",
                mode, bundle.bundleDigest(), fixedCase.digest(), verdict.status(), verdict.row());
        return rows;
    }

    private static String markerReceipt(Outcome outcome) {
        if (outcome.effects().isEmpty() && "COMPLETED".equals(outcome.classification())) return "NOT_DISPATCHED";
        for (String receipt : List.of("CONFIRMED", "NONE")) {
            if (outcome.effects().equals(List.of(Map.of("step", "mark", "capability", MARKER, "state", receipt)))
                    && outcome.classification().equals(receipt.equals("NONE") ? "BUSINESS_REJECTION" : "COMPLETED"))
                return receipt;
        }
        throw new IllegalStateException("Unexpected receive outcome: " + outcome.toMap());
    }

    private static String release(Outcome outcome, Map<String, Lot> lots, String lot) {
        var calls = outcome.trace().stream().filter(event -> "CALL_DISPATCHED".equals(event.get("event"))).toList();
        check(calls.size() == 1 && POLICY.equals(calls.getFirst().get("capability")) && outcome.effects().isEmpty(),
                "Release must dispatch one read and no effects: " + outcome.toMap());
        if ("BUSINESS_REJECTION".equals(outcome.classification()) && outcome.result() == null
                && Map.of("code", "ACCESS_DENIED", "path", "/steps/0").equals(outcome.error())) return "UNAVAILABLE";
        check("COMPLETED".equals(outcome.classification()) && outcome.error() == null,
                "Release unavailable or invalid: " + outcome.toMap());
        var result = outcome.result();
        if (Map.of("decision", "DENY", "message", "Operation restricted.").equals(result)) return "DENIED";
        check(Map.of("decision", "ALLOW", "message", "").equals(result), "Invalid release decision");
        check(lots.replace(lot, Lot.RECEIVED, Lot.RELEASED), "Only the received lot can be released");
        return "ALLOWED";
    }

    private static Outcome invoke(Prepared program, String action, Step step, Map<String, Object> actorBinding) {
        long start = System.nanoTime();
        LongSupplier clock = () -> (System.nanoTime() - start) / 1_000_000;
        var invocation = new BoundEffectInvocation(actorBinding, new Deadline(clock, 1000),
                UUID.randomUUID(), Map.of("id", action + "-" + step.lot(), "source", step.lot()));
        return KeirRuntime.invokeBoundEffectProgram(program, step.input(), invocation).toCompletableFuture().join();
    }

    private static BoundEffectAdapter unused(String keyType) {
        return new BoundEffectAdapter("1", "simulation", keyType, (args, bindings, ms, context) -> {
            throw new AssertionError("Unexpected capability dispatch");
        });
    }

    private static void check(boolean condition, String message) {
        if (!condition) throw new IllegalStateException(message);
    }
}
