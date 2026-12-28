package dev.keir.runtime;

import java.util.*;
import java.util.regex.Pattern;
import static dev.keir.runtime.RuntimeData.*;

/** Exact bundle admission and ordered host-observation comparison. */
public final class MiniApp {
    private static final String FORMAT = "keir-mini-app/1";
    private static final int MAX_EVIDENCE_BYTES = 32_000;
    private static final Pattern HOOK = Pattern.compile("[A-Za-z][A-Za-z0-9.]{0,99}");
    private static final Pattern PIN = Pattern.compile("sha256:[a-f0-9]{64}");
    private static final Set<String> ENVELOPE = Set.of("bundleDigest", "caseDigest", "rows");

    private MiniApp() {}

    public record Bundle(String bundleDigest, Map<String, KeirRuntime.Prepared> hooks, String configDigest) {
        public Bundle(String bundleDigest, Map<String, KeirRuntime.Prepared> hooks) { this(bundleDigest,hooks,null); }
        public Bundle { hooks = Map.copyOf(hooks); }
    }
    public record Verdict(String status, Integer row) {}

    public static Bundle prepare(byte[] manifestBytes, Map<String, byte[]> artifacts,
                                 Map<String, KeirRuntime.BoundModel> models) {
        return prepare(manifestBytes,artifacts,models,null,false);
    }

    public static Bundle prepare(byte[] manifestBytes, Map<String, byte[]> artifacts,
                                 Map<String, KeirRuntime.BoundModel> models, Object params) {
        return prepare(manifestBytes,artifacts,models,params,true);
    }

    private static Bundle prepare(byte[] manifestBytes, Map<String, byte[]> artifacts,
                                  Map<String, KeirRuntime.BoundModel> models, Object params, boolean supplied) {
        if (manifestBytes == null || artifacts == null || models == null || manifestBytes.length > 4096)
            throw invalidBundle();
        var bytes = manifestBytes.clone();
        var manifest = map(parseCanonical(bytes), "");
        if (!manifest.keySet().equals(Set.of("format", "hooks")) || !FORMAT.equals(manifest.get("format")))
            throw invalidBundle();
        var hooks = map(manifest.get("hooks"), "");
        if (hooks.isEmpty() || hooks.size() > 8 || !hooks.keySet().equals(artifacts.keySet())
                || !hooks.keySet().equals(models.keySet())) throw invalidBundle();
        var prepared = new LinkedHashMap<String, KeirRuntime.Prepared>();
        String configDigest = null;
        for (var entry : hooks.entrySet()) {
            String hook = entry.getKey();
            byte[] artifact = artifacts.get(hook);
            if (!HOOK.matcher(hook).matches() || !matches(PIN, entry.getValue())
                    || artifact == null || artifact.length > Profile.ARTIFACT_BYTES) throw invalidBundle();
            byte[] snapshot = artifact.clone();
            if (!digest(snapshot).equals(entry.getValue()) || !hook.equals(map(parseCanonical(snapshot), "").get("entrypoint")))
                throw invalidBundle();
            var result = supplied ? KeirRuntime.prepareProgram(snapshot,models.get(hook),params)
                    : KeirRuntime.prepareProgram(snapshot,models.get(hook));
            if (!result.succeeded() || (configDigest != null && !configDigest.equals(result.configDigest()))) throw invalidBundle();
            configDigest = result.configDigest();
            prepared.put(hook, result.prepared());
        }
        return new Bundle(digest(bytes), prepared, configDigest);
    }

    public static Verdict compare(Map<String, Object> expected, Map<String, Object> observed) {
        try {
            canonical(expected, MAX_EVIDENCE_BYTES);
            canonical(observed, MAX_EVIDENCE_BYTES);
            if (!envelope(expected) || !envelope(observed)
                    || !expected.get("bundleDigest").equals(observed.get("bundleDigest"))
                    || !expected.get("caseDigest").equals(observed.get("caseDigest"))) return reject();
            var rows = list(expected.get("rows"), "");
            var actualRows = list(observed.get("rows"), "");
            if (rows.size() != actualRows.size()) return reject();
            var steps = new HashSet<Object>();
            int mismatch = -1, unknown = -1;
            for (int i = 0; i < rows.size(); i++) {
                var row = map(rows.get(i), "");
                var actual = map(actualRows.get(i), "");
                var step = row.get("step");
                if (!row.keySet().equals(Set.of("step", "facts")) || !matches(HOOK, step) || !steps.add(step)
                        || !(row.get("facts") instanceof Map<?, ?> facts) || facts.isEmpty()
                        || !step.equals(actual.get("step"))) return reject();
                if ("KNOWN".equals(actual.get("state")) && actual.keySet().equals(Set.of("step", "state", "facts"))
                        && actual.get("facts") instanceof Map<?, ?>) {
                    if (mismatch == -1 && !Arrays.equals(canonical(row.get("facts")), canonical(actual.get("facts"))))
                        mismatch = i;
                } else if ("UNKNOWN".equals(actual.get("state")) && actual.keySet().equals(Set.of("step", "state"))) {
                    if (unknown == -1) unknown = i;
                } else return reject();
            }
            if (mismatch != -1) return new Verdict("FAIL", mismatch);
            if (unknown != -1) return new Verdict("INCONCLUSIVE", unknown);
            return new Verdict("PASS", null);
        } catch (RuntimeException malformed) {
            return reject();
        }
    }

    private static boolean envelope(Map<String, Object> value) {
        return value.keySet().equals(ENVELOPE) && matches(PIN, value.get("bundleDigest"))
                && matches(PIN, value.get("caseDigest")) && value.get("rows") instanceof List<?> rows
                && !rows.isEmpty() && rows.size() <= 64;
    }

    private static boolean matches(Pattern pattern, Object value) {
        return value instanceof String text && pattern.matcher(text).matches();
    }

    private static Verdict reject() { return new Verdict("REJECT", null); }
    private static IllegalArgumentException invalidBundle() { return new IllegalArgumentException("Invalid mini-app bundle"); }
}
