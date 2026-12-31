# Cut Daymark test runtime

<!-- agent-workflow:start -->
**Outcome:** Target a 50% cut in Daymark test runtime. Keep worthwhile verified improvements if the result falls short.

**Target:** Daymark test code and fixtures, measured against `8c8d6ab3f3bf2b757c90b92cf8662bc16f09d01c`.

**Scope:** Profile and reduce test and setup overhead independently of active M2 qualification.

**Constraints:** Preserve full Node and both Chromium lanes, all required JVM cases, existing assertions and negative controls, product code, and the hosted release gate.

**Completion criteria:** Compare full before and after runs at equal worker counts with equivalent setup and coverage. Report total and per-lane times, setup, percentage saved, and the largest remaining bottleneck.

**Requirement baseline:**
{"source":"User direction on Core and Demo test runtime","outcome":"Target a 50% cut in Daymark test runtime. Keep worthwhile verified improvements if the result falls short.","scope":"Profile and reduce test and setup overhead independently of active M2 qualification.","constraints":"Preserve full Node and both Chromium lanes, all required JVM cases, existing assertions and negative controls, product code, and the hosted release gate.","completion_criteria":"Compare full before and after runs at equal worker counts with equivalent setup and coverage. Report total and per-lane times, setup, percentage saved, and the largest remaining bottleneck."}

**Relationships:**
{"schema_version":1,"sources":[],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Moderate

**Reason:** Fixture optimizations can silently weaken required native or browser coverage.

**Discovery:** Reuse the timing and test inventory from the [Daymark CI record](daymark-ci-simplification.md). The two JVM Chromium cases spend time recompiling fixtures.

**Material assumptions:** Reusing fixture setup within a test is safe only if independent state and the real JVM path are preserved. Drop trials that trade away coverage or have no repeatable benefit.

**Plan:** Reuse JVM fixture setup within each affected test. Try a bounded layout-fixture simplification and keep it only if it passes the original layout checks and reduces time. Keep both changes in an isolated test-only patch.

**Verification plan:**
- End-to-end and per-lane savings → Compare full suites on matched workers, toolchain and caches, including setup.
- Equivalent coverage → Compare required inventory and assertions. Run all three JVM cases and the affected layout checks in both versions.

**Plan review:** Agent technical review: Architect cleared the once-per-journey JVM compilation and the worker-owned layout seed on `8c8d6ab`. Exact review references are in the private handoff.

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

All three required JVM cases passed in the focused pair. The two Chromium cases took **85.647s → 67.664s (21.0% less time)** including per-test compiler setup and cleanup. The unchanged Node JVM control took 5.454s → 5.320s. All 25 browser observations still ran in fresh JVMs; one `javac` replaced per-observation source compilation.

The focused layout pair passed all 22 cases on both versions, including exact initial selections for both owners and the corruption isolation check on the candidate. It took **277.839s → 201.197s (27.6% less time)** and used 58 → 16 compiler launches. The baseline overlapped another profiling run, so use the sequential full comparison for the runtime verdict.

The architect gave a scoped result GO for the exact three-file patch, SHA-256 `2d5161c8cfd12a55be2cf7fe1632052dc00a4a07a82cd38d5557a3a194a21870` on `8c8d6ab`. Review covered test isolation, lifecycle evidence, JVM control preservation and teardown. The JVM browser fixture requires a matching JDK 21 `javac`: beside an explicit `KEIR_JAVA_BIN` path or alongside `java` on `PATH`. No hosted dispatch or integration.

Full local baseline passed at two workers per lane: **3,131.4s sequential elapsed**, with 19.8s for pin checks, cached install and build; Node 1,126.1s, Chromium 1 950.5s, Chromium 2 1,034.3s. Node passed 967 with 13 skips (the extra skip is the POSIX permission check on Windows); Chromium passed 101 and 317. All three JVM cases ran and passed. The bench wrapper left the baseline directory current and could not start its second invocation by relative path. The candidate run was started from the correct directory without repeating any completed suite.

The exact reviewed patch passed the full Node inventory again (967 pass, 13 skips), and all three required JVM cases passed. Chromium lane 1 had 100 pass and one failure in the unchanged Personal view concurrency journey: the editor stayed open on the concurrent settings save. Chromium lane 2 passed all 317. The same Personal journey passed separately on the M3 candidate, which moves full proof reads outside the per-invocation deadline; this does not explain the older failure by itself.

Trace reconciliation: the two intercepted settings saves sent the same operation and request body two milliseconds apart. One returned HTTP 200 with `CLOSED / CHECK_OUTDATED`; the other returned HTTP 409. The browser received the closed receipt; neither response contained a saved revision. This fits the existing code path where one recheck closes the decision and the duplicate's expected request hash conflicts with the closed receipt marker. The trace does not identify why the recheck closed. Both requests finished in about 2.1–2.2s, which does not identify the internal one-second evaluation deadline. The Personal spec and host code are unchanged; the JVM change could affect only neighboring-worker timing in this lane. The layout seed runs in the other lane.

| Local measurement | Baseline | Candidate | Observed change |
|---|---:|---:|---:|
| Setup: pin checks, cached install and build | 19.774s | 8.258s | 58.2% less |
| Node | 1,126.058s | 990.227s | 12.1% less |
| Chromium 1 | 950.450s | 954.205s | 0.4% more; one failure |
| Chromium 2 | 1,034.324s | 1,049.693s | 1.5% more |
| Total elapsed, lanes run sequentially | 3,131.407s | 3,003.394s | 4.1% less; failed candidate |

The runs had identical test titles: 980 Node, 101 Chromium 1 and 317 Chromium 2. Node results also matched by status. Both runs used two workers per lane, Node 24.14.1, JDK 21.0.12.1, the same lockfile, verified JVM pins and the same Chromium headless shell. The baseline started with no local dependency directory; the candidate had a prior installation. Cached `npm ci --offline` took 16.141s → 4.979s. Host load and OS caches were not measured; unchanged Node execution was 12.1% shorter while both browser lanes took longer.

The largest remaining lane on the candidate was Chromium 2 (1,049.7s); the longest case was the failed Personal settings journey in Chromium 1 (about 210s). Across the 22 layout tests, summed case time fell from 258.1s to 175.1s in the full runs, but Chromium 2 wall time did not improve. The 50% target was not met, and the failed candidate and timing variation prevent an overall speedup claim. The exact reviewed patch, logs and traces were saved and sent to the manager before both scratch worktrees were removed. New benchmarks are paused at the manager's direction while exact M3 qualification and the shared settings path take priority. No integration or hosted dispatch.

The saved three-file patch still matches the reviewed digest, and `git apply --check` passed on `7206214`, which includes the duplicate settings-save fix. The next comparison can reuse this patch on the accepted base. Check the new baseline inventory before comparing: `7206214` has 982 hosted Node cases, while the historical comparison expected 980. No benchmark was started during live M3 acceptance.

The patch also applies cleanly to `02e9550`. The retained approval fixture is present, all six archived JVM source hashes match this build's pins, and the local Node and JDK match the earlier comparison. For the next pair, start both copies without `node_modules`, use identical warmed package inputs and two workers per lane, and launch each run from an explicit checkout path. Keep the earlier timing logs. Compare the full test inventories and verify all three JVM cases before claiming a gain.

The M3 hold cleared on accepted Daymark `80c770d`. The exact reviewed patch applies there. A sequential matched local pair started from two clean copies of that revision, with the same warmed package inputs, pinned JVM fixtures, browser and two workers per lane. The timings and inventory are pending.

Both matched Node lanes passed the same 982 cases (969 passed, 13 skipped), with 1,033.645s → 1,008.880s (2.40% less). No patch path changes the Node test command or primary Node suite, so this is run-to-run variation rather than an attributable Node gain. Candidate Chromium lane 1 finished in 946.505s versus 960.408s baseline, but the retained two-account Personal test hit its 220s limit and a Team review button appeared after its assertion timed out. Do not count this as a verified lane gain. Lane 2 and the full comparison are pending.

The matched full comparison completed: **3,027.703s → 3,253.224s (7.45% slower)**. Lane 2 took 1,023.400s → 1,288.674s and had two failures outside the changed layout file; lane 1 also had two failures. Inventories match (982 Node, 101 Chromium 1, 317 Chromium 2) and all three mandatory JVM cases passed in both runs. The full patch is not accepted. The focused JVM and layout gains are retained as evidence; keep only independently verified changes that preserve the full gates.

Both scratch worktrees were removed. The original patch digest, exact inventories, timings and failure traces are retained with the benchmark evidence.

The separate two-file JVM optimization on [`f04bbde`](https://github.com/rore/keir-demo-app/commit/f04bbde44f9fb64629d3c6b172a39ea602df6f43) was remeasured against exact `98e0b67`: both Chromium JVM cases passed at two workers in **87.998s → 75.901s (13.75% less)**. The compiled fixture is shared within one journey; each runtime invocation stays in its own JVM. The normal source-launch control stays intact. This is a focused gain, with no full-suite claim. Retain it independently of the rejected layout patch.

The JVM-only change is in the combined Daymark qualification branch. Its two Chromium checks and the unchanged Node JVM control passed [full hosted qualification](https://github.com/rore/keir-demo-app/actions/runs/52872021462/attempts/1) on `022775d`. No layout optimization or test timeout change is in that candidate. The hosted timing qualifies the demo and is not a matched benchmark.
