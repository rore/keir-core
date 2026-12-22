import com.fasterxml.jackson.core.JsonFactory;
import dev.keir.runtime.KeirRuntime;
import dev.keir.runtime.KeirRuntime.*;
import dev.keir.runtime.MiniApp;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;

import static java.util.concurrent.CompletableFuture.completedFuture;

/** Isolated JVM host for replaying native lot operations against exact compiled artifacts. */
class LotVerification {
    private static final String RECEIVE = "LotReceived";
    private static final String RELEASE = "BeforeLotRelease";
    private enum State { RECEIVED, MARKED, RELEASED }

    // The host passes the authorized actor and a case identity, without expectations.
    // stdin: {caseDigest, initial: {}, actions: [{id, operation, args}]}.
    // Bundle directory: manifest.json and one <entrypoint>.json per selected hook.
    public static void main(String[] args) throws Exception {
        require(args.length == 4, "Expected model directory, bundle directory, actor and mode");
        boolean suppress = switch (args[3]) {
            case "normal" -> false;
            case "without-marker" -> true;
            default -> throw new IllegalArgumentException("Unknown mode");
        };
        byte[] bytes = System.in.readNBytes(32_001);
        require(bytes.length <= 32_000, "Case exceeds the fixture input limit");
        var input = object(document(bytes), "caseDigest", "initial", "actions");
        String caseDigest = text(input.get("caseDigest"));
        require(caseDigest.matches("sha256:[a-f0-9]{64}"), "Invalid case digest");
        object(input.get("initial"));
        require(input.get("actions") instanceof List<?> actions && !actions.isEmpty() && actions.size() <= 64,
                "Expected bounded actions");
        run(Path.of(args[0]), Path.of(args[1]), text(args[2]), suppress, caseDigest, (List<?>) input.get("actions"));
    }

    private static void run(Path models, Path bundleDir, String actor, boolean suppress, String caseDigest,
                            List<?> actions) throws Exception {
        var lots = new HashMap<String, State>();
        var receiptTimes = new HashMap<String, Object>();
        var lastRead = new AtomicReference<String>();
        var bindings = Map.<String, Object>of("actorId", actor);
        var mark = new BoundEffectAdapter("1", "simulation", "example.LotIntakeKey", (args, protectedArgs, ms, context) -> {
            String lot = (String) context.event().get("source");
            if (suppress || !bindings.equals(protectedArgs) || lots.get(lot) != State.RECEIVED
                    || !Map.of("lot", lot, "at", receiptTimes.get(lot)).equals(args))
                return completedFuture(Map.of("kind", "BUSINESS_REJECTION", "code", "ACCESS_DENIED", "effect", "NONE"));
            lots.put(lot, State.MARKED);
            return completedFuture(Map.of("kind", "SUCCESS", "effect", "CONFIRMED", "value", Map.of("lot", lot)));
        });
        var policy = new BoundEffectAdapter("1", "simulation", "example.LotReleaseKey", (args, protectedArgs, ms, context) -> {
            String lot = (String) context.event().get("source");
            require(bindings.equals(protectedArgs) && args.isEmpty(), "Invalid policy binding");
            State state = lots.get(lot);
            if (state == null || state == State.RELEASED)
                return completedFuture(Map.of("kind", "BUSINESS_REJECTION", "code", "ACCESS_DENIED"));
            boolean restricted = state == State.MARKED;
            lastRead.set(restricted ? "RESTRICTED" : "CLEAR");
            return completedFuture(Map.of("kind", "SUCCESS", "value", Map.of("restricted", restricted)));
        });
        var artifacts = new HashMap<String, byte[]>();
        var bound = new HashMap<String, BoundModel>();
        load(RECEIVE, bundleDir, models.resolve("receive-dcm.json"), Map.of("lot.mark", mark), artifacts, bound);
        load(RELEASE, bundleDir, models.resolve("release-dcm.json"), Map.of("policy.get", policy), artifacts, bound);
        var bundle = MiniApp.prepare(Files.readAllBytes(bundleDir.resolve("manifest.json")), artifacts, bound);
        // All registered capabilities use the same one host-bound parameter.
        var receiveBindings = actorBindings(artifacts.get(RECEIVE), bindings);
        var releaseBindings = actorBindings(artifacts.get(RELEASE), bindings);
        var rows = new ArrayList<Row>();
        var invocations = new ArrayList<Invocation>();
        var ids = new HashSet<String>();
        for (Object item : actions) {
            var action = object(item, "id", "operation", "args");
            String id = text(action.get("id"));
            require(id.matches("[A-Za-z][A-Za-z0-9.]{0,99}") && ids.add(id), "Invalid action identity");
            String op = text(action.get("operation"));
            var args = switch (op) {
                case "lots.receive" -> object(action.get("args"), "lot", "labels", "receivedAt");
                case "lots.release" -> object(action.get("args"), "lot");
                default -> throw new IllegalArgumentException("Unknown native operation");
            };
            String lot = text(args.get("lot"));
            String result;
            lastRead.set("NOT_READ");
            if (op.equals("lots.receive")) {
                require(args.get("labels") instanceof List<?> labels && labels.size() <= 16
                        && labels.stream().allMatch(label -> label instanceof String), "Invalid receipt labels");
                String receivedAt = text(args.get("receivedAt"));
                require(receivedAt.matches("(?!0000)[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\\.[0-9]{3}Z"),
                        "Expected UTC receipt time with milliseconds");
                Instant.parse(receivedAt);
                require(lots.putIfAbsent(lot, State.RECEIVED) == null, "Lot already received");
                receiptTimes.put(lot, receivedAt);
                var hook = bundle.hooks().get(RECEIVE);
                result = hook == null ? "NO_POLICY"
                        : markerResult(invoke(hook, args, receiveBindings, id, lot, RECEIVE, invocations));
            } else {
                var hook = bundle.hooks().get(RELEASE);
                State state = lots.get(lot);
                if (state == null || state == State.RELEASED) result = "UNAVAILABLE";
                else if (hook == null) result = "NO_POLICY";
                else result = releaseResult(invoke(hook, args, releaseBindings, id, lot, RELEASE, invocations));
                if ("ALLOWED".equals(result) || "NO_POLICY".equals(result)) lots.put(lot, State.RELEASED);
            }
            State state = lots.get(lot);
            rows.add(new Row(id, result == null ? null : Map.of("lot", lot,
                    "native", state == null ? "ABSENT" : state.name(), "result", result, "policyRead", lastRead.get())));
        }
        write(bundle.bundleDigest(), caseDigest, rows, invocations);
    }

    private static Map<String, Object> actorBindings(byte[] artifact, Map<String, Object> bindings) throws Exception {
        if (artifact == null) return Map.of();
        var steps = (List<?>) ((Map<?, ?>) document(artifact)).get("steps");
        return steps.stream().anyMatch(step -> "CALL".equals(((Map<?, ?>) step).get("op"))) ? bindings : Map.of();
    }

    private static void load(String hook, Path dir, Path model, Map<String, BoundEffectAdapter> adapters,
                             Map<String, byte[]> artifacts, Map<String, BoundModel> bound) throws Exception {
        Path file = dir.resolve(hook + ".json");
        if (!Files.exists(file)) return;
        var binding = KeirRuntime.bindModel(Files.readAllBytes(model), adapters);
        require(binding.succeeded(), "Couldn't bind native model: " + binding.diagnostic());
        artifacts.put(hook, Files.readAllBytes(file));
        bound.put(hook, binding.boundModel());
    }

    private static Outcome invoke(Prepared program, Map<String, Object> args, Map<String, Object> bindings,
                                  String id, String lot, String entrypoint, List<Invocation> invocations) {
        long start = System.nanoTime();
        var invocation = new BoundEffectInvocation(bindings, new Deadline(() -> (System.nanoTime() - start) / 1_000_000, 1000),
                UUID.randomUUID(), Map.of("id", id, "source", lot));
        var outcome = KeirRuntime.invokeBoundEffectProgram(program, args, invocation).toCompletableFuture().join();
        if ("COMPLETED".equals(outcome.classification()) || "BUSINESS_REJECTION".equals(outcome.classification()))
            invocations.add(new Invocation(id, entrypoint));
        return outcome;
    }

    private static String markerResult(Outcome outcome) {
        if ("COMPLETED".equals(outcome.classification()) && outcome.effects().isEmpty()) return "NOT_DISPATCHED";
        if (outcome.effects().size() != 1 || !"lot.mark".equals(outcome.effects().getFirst().get("capability"))) return null;
        Object receipt = outcome.effects().getFirst().get("state");
        if ("COMPLETED".equals(outcome.classification()) && "CONFIRMED".equals(receipt)) return "CONFIRMED";
        if ("BUSINESS_REJECTION".equals(outcome.classification()) && "NONE".equals(receipt)) return "NONE";
        return null;
    }

    private static String releaseResult(Outcome outcome) {
        if (!"COMPLETED".equals(outcome.classification()) || !outcome.effects().isEmpty()) return null;
        return switch ((String) outcome.result().get("decision")) {
            case "ALLOW" -> "ALLOWED";
            case "DENY" -> "DENIED";
            default -> null;
        };
    }

    private static Object document(byte[] bytes) throws Exception {
        var options = new LoaderOptions();
        options.setAllowDuplicateKeys(false);
        options.setMaxAliasesForCollections(0);
        options.setNestingDepthLimit(16);
        return new Yaml(new SafeConstructor(options))
                .load(StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes)).toString());
    }

    private record Row(String step, Map<String, String> facts) {}
    private record Invocation(String step, String entrypoint) {}

    private static void write(String bundle, String scenario, List<Row> rows, List<Invocation> invocations) throws Exception {
        try (var json = new JsonFactory().createGenerator(System.out)) {
            json.writeStartObject();
            json.writeStringField("bundleDigest", bundle);
            json.writeStringField("caseDigest", scenario);
            json.writeArrayFieldStart("rows");
            for (Row row : rows) {
                json.writeStartObject();
                json.writeStringField("step", row.step());
                json.writeStringField("state", row.facts() == null ? "UNKNOWN" : "KNOWN");
                if (row.facts() != null) {
                    json.writeObjectFieldStart("facts");
                    for (var fact : row.facts().entrySet()) json.writeStringField(fact.getKey(), fact.getValue());
                    json.writeEndObject();
                }
                json.writeEndObject();
            }
            json.writeEndArray();
            json.writeArrayFieldStart("invocations");
            for (Invocation invocation : invocations) {
                json.writeStartObject();
                json.writeStringField("step", invocation.step());
                json.writeStringField("entrypoint", invocation.entrypoint());
                json.writeEndObject();
            }
            json.writeEndArray();
            json.writeEndObject();
        }
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> object(Object value, String... fields) {
        require(value instanceof Map<?, ?> map && map.keySet().equals(Set.of(fields)), "Unexpected object shape");
        return (Map<String, Object>) value;
    }

    private static String text(Object value) {
        require(value instanceof String s && !s.isBlank() && s.length() <= 128, "Expected bounded text");
        return (String) value;
    }

    private static void require(boolean condition, String message) {
        if (!condition) throw new IllegalArgumentException(message);
    }
}
