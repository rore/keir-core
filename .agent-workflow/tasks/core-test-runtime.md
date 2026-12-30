# Cut Keir Core test runtime

<!-- agent-workflow:start -->
**Outcome:** Target a 50% cut in Keir Core test runtime. Keep verified improvements even if they fall short.

**Target:** Keir Core, based on verified main `faacd4edbb2e19db8afd936de6a4b3f37a66b9a0`.

**Scope:** Profile the default Core test suites and remove measured test and setup overhead. Work independently of M2.

**Constraints:** Preserve required checks, assertions, negative controls and compiler/Java/Node conformance. Keep production behavior and release gates intact.

**Completion criteria:** Report before/after wall time at equal worker count with equivalent setup and coverage. Report the percentage saved, per-lane times, and any remaining bottleneck that explains a missed target.

**Requirement baseline:**
{"source":"User direction on Core test runtime","outcome":"Target a 50% cut in Keir Core test runtime. Keep verified improvements even if they fall short.","scope":"Profile the default Core test suites and remove measured test and setup overhead. Work independently of M2.","constraints":"Preserve required checks, assertions, negative controls and compiler/Java/Node conformance. Keep production behavior and release gates intact.","completion_criteria":"Report before/after wall time at equal worker count with equivalent setup and coverage. Report the percentage saved, per-lane times, and any remaining bottleneck that explains a missed target."}

**Relationships:**
{"schema_version":1,"sources":[],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Moderate

**Reason:** Test setup and fixture changes can silently weaken shared coverage.

**Discovery:** The verified base passed [Core main checks](https://github.com/rore/keir-core/actions/runs/52260420064). Reuse logs for hotspot discovery.

**Material assumptions:** The default fast suites have removable overhead. If profiling shows no worthwhile safe change in a lane, report the measured limit.

**Plan:** Start with the largest measured hotspot. Prefer removing redundant setup, builds, or process launches to adding parallelism or infrastructure.

**Verification plan:**
- End-to-end and per-lane savings → Run Maven `clean verify`, offline `npm ci` and `npm test` before and after on one checkout, with the same toolchain, worker defaults and populated caches.
- Equivalent coverage → Compare Java test identities and Node totals. Check standalone schemas, exact CLI output and exit codes, and an explicit CLI rejection before dispatch.

**Plan review:** See Plan review below.

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

## Profiling

Remote `main` matched the assigned pin when the isolated `core-test-runtime` checkout was created. Run `52260420064` contains CodeQL jobs only. The recent separate Keir contract run `52260179409` measured Java coverage verification at 67 seconds, Node coverage at 3 seconds, and `ScenarioHostTest` at 28.15 seconds. Its Java reactor reported 18.66 seconds for compiler, 10.73 for runtime and 32.30 for the teaching host. These hosted timings guide profiling; they are not the exact-base comparison.

`ScenarioHost` starts Python and constructs the same pinned JSON Schema validators for each scenario. A local probe measured 170 ms for imports, 156 ms for validator setup and about 6 ms per validation.

Exact-base local run: 177.880 seconds with warm dependency caches and clean build output. Maven `clean verify` took 157.708 seconds (236 tests, no failures or skips); `npm ci --offline` took 17.400 seconds; the Node default suite took 2.722 seconds (539 tests, no failures or skips). `ScenarioHostTest` accounted for 59.99 seconds across all eight tests.

## Plan review

Agent technical review: Independent architecture GO on `faacd4e` for one sequential test-only checker.

Reuse the pinned validators and report logic, validate original bytes and the host-selected revision at the existing check point, and keep the default CLI success and rejection control. Bound and reap the helper; transport failures must never pass as expected schema rejections.

## Implementation

Candidate source tree `9f141b28f36fe93466ca62dee24fef4cbc4fc8da` reuses the Python schema validators only in `ScenarioHostTest`. Each scenario still passes native decoding, the shared schema, and the native byte checks in the original order. The test helper receives original bytes and the chosen revision, and infrastructure failures cannot count as expected structural rejections. A new control exercises the unchanged default CLI path on a valid scenario and rejects invalid structure before dispatch. This is an equivalent test setup change with an added direct CLI control.

The standalone schema suite passed across revisions 1–4. Twelve old/new standalone CLI comparisons across revisions 2–4 matched exit code, stdout and stderr for valid, structurally invalid, malformed and missing documents. Redline was Gray with no boundary violation on the five source paths.

## Evidence

Use the repeated before/after measurements on one checkout with clean Maven outputs, warm dependency caches and unchanged worker defaults. The first pair had a 15.082-second difference in unrelated npm setup; the repeat had a 0.004-second difference.

| Lane | Before | After |
| --- | ---: | ---: |
| Java clean verify | 106.101 s | 52.337 s |
| npm ci, offline | 2.066 s | 2.070 s |
| Node default tests | 1.952 s | 1.928 s |
| **End to end** | **110.129 s** | **56.335 s** |

End-to-end time fell 48.85% and Java time fell 50.67%. `ScenarioHostTest` alone fell from 53.520 to 2.485 seconds. The exact Java inventory retained all 236 baseline tests and added one default-CLI check; all 237 Java and 539 Node tests passed without skips. Cold dependency downloads were not measured. The compiler and Java runtime took 24.173 and 16.220 seconds in the final Maven reactor; they are the largest remaining lanes and outside the reviewed checker change.

To reproduce, run `mvnw -o -B -ntp -Dmaven.repo.local=<warm-repo> clean verify` with `KEIR_SCENARIO_PYTHON` pointing to the interpreter for the pinned schema dependency, then run offline `npm ci` and `npm test` from `CONTRIBUTING.md`. Compare `faacd4e` with the change that adds this record, using the same caches and worker defaults.

## Result review

Agent technical review: Independent architecture GO on the five-file source delta from `faacd4e`.

Reviewed revision: `9f141b28f36fe93466ca62dee24fef4cbc4fc8da`.

Verification adequacy: The review confirmed original bytes, trusted revision, check order, all eight original tests and the new direct CLI control. It also confirmed the serialized exchange bounds reads and writes, expected rejection is distinct from transport failure, and teardown forcibly reaps the helper with a bound. The repeated full measurement confirmed 48.85% savings with all required checks retained.

Manager verified the repeated timing file, the single added Java CLI test and the preserved patch SHA-256 `495fd7921f5aeb8eb1150a79d0accbe4d742f453e937329ab5841c40fa57a648`. The 48.85% improvement is accepted as the Core result. The patch is ready for authorized integration.
