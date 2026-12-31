# Adopt the paired comparison SDK in Daymark

<!-- agent-workflow:start -->
**Outcome:** Daymark reports changes to which tasks qualify even when the visible result is unchanged. A stale, unauthorized or expired comparison cannot justify a saved decision.

**Target:** Daymark `e5d6f4b52e03f5456826d9b06345e100b5e4b80e`; [SDK host boundary phase 1](../../docs/internal/authoring-sdk-host-boundary.md#1-close-the-safety-and-comparison-gaps).

**Scope:** Final host checks for exact comparisons, one reviewed SDK repin, and cutoff transitions in saved Live/Draft comparison, Studio preview and settings preview.

**Constraints:** Preserve one bounded authorized snapshot and the existing deadline. Preserve exact revision, configuration, approval and receipt identity. No provider calls, task writes from comparison, Phase 2, rollout or package publication.

**Completion criteria:** Distinguish hidden and below-limit transitions from tasks entering or leaving the visible list in all three surfaces. Stale or denied reads reject; deadline expiry is incomplete and prevents a decision. Test both directions and preserve legacy pairing, movement and ordering, settings and restore.

**Requirement baseline:**
{"source":"SDK host boundary phase 1 Daymark adoption","outcome":"Daymark reports changes to which tasks qualify even when the visible result is unchanged. A stale, unauthorized or expired comparison cannot justify a saved decision.","scope":"Final host checks for exact comparisons, one reviewed SDK repin, and cutoff transitions in saved Live/Draft comparison, Studio preview and settings preview.","constraints":"Preserve one bounded authorized snapshot and the existing deadline. Preserve exact revision, configuration, approval and receipt identity. No provider calls, task writes from comparison, Phase 2, rollout or package publication.","completion_criteria":"Distinguish hidden and below-limit transitions from tasks entering or leaving the visible list in all three surfaces. Stale or denied reads reject; deadline expiry is incomplete and prevents a decision. Test both directions and preserve legacy pairing, movement and ordering, settings and restore."}

**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:authoring-sdk-host-boundary"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Moderate

**Reason:** Comparison freshness and completeness affect disclosure and eligibility. Daymark continues to own native permissions and decisions.

**Discovery:** The saved comparison endpoint uses exact Live/Draft pins. Its collection wrapper and legacy path check freshness and authority after evaluation but can miss expiry during those checks. Studio and settings share `checkPreparedSuggestion`, which checks fresh evidence and the snapshot after comparison. Saved comparison and Studio present cutoff counts; settings currently only presents reorder count and changes to displayed tasks.

**Material assumptions:** The SDK owns classification. The host owns its final native snapshot, authorization and revision checks. The SDK archive is a separate dependency; any local deadline correction must stand on the current API and avoid duplicating its replacement.

**Plan:** Preserve all existing final guards and check expiry before definitive disclosure or acceptance. Adopt the exact independently cleared package after it is available. Use its classifications directly in all three surfaces.

**Verification plan:**
- Final freshness, authority and expiry → deterministic host checks, including an empty snapshot; retain rejection and incomplete-decision controls.
- Both cutoff transition directions → exercise the real installed SDK and authenticated Daymark entry points, check counts and rows, and confirm that visual summaries use the corresponding wording.
- Compatibility and read-only behavior → build, run focused native and browser suites, and compare retained state before and after preview; verify exact settings and Restore.

**Plan review:** Agent technical review: the architect cleared the host deadline and freshness plan on `e5d6f4b`. Preserve native fences and receipt replay. Carry the fresh check's deadline through definitive disclosure, preview token issuance and final pre-save checks. The archive review remains separate.

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

## Baseline

On `e5d6f4b`, `tests/personal-review.test.mjs` and `tests/studio-turns.test.mjs` passed all 23 tests with the currently installed packages. The architect separately reproduced an empty collection returning `definitive: true` when the final paired freshness check moved the clock to the deadline. That boundary is the regression target even when there are no rows.

## Implementation

The candidate keeps one snapshot and deadline, validates the shared clock through the final paired check and applies the deadline through native response shaping and preview and decision fences. Late expiry withholds definitive comparison counts and decision authority. Stale, denied and aborted checks still reject. The preview token keeps its separate deliberation lifetime, and a decision rechecks with a fresh bounded deadline.

The repin installs `keir-authoring-0.1.3-boundary-safety.tgz` from Core `872232d57b287f2708847d4a90a3288eff2f2baa`, archive SHA-256 `14f2cd20d61e3b1f8b2e1bba0f7790e149fad873d0d41327d430922f7078eeac`. The previous archive, runtime, compiler and preparation assets are retained. All three comparison surfaces show the two new SDK classifications separately from changes to displayed membership.

## Verification

The build, package provenance, final-clock probes, and real saved comparison and settings transitions passed. The package test compares every installed file and the retained built asset digests. The settings regression proves both hidden/below-limit directions and exact restore. Simulated clock expiry at the final native reads hides definitive rows, denies a preview token and closes settings and suggestion decisions without saving a revision.

The expanded Node run on `e325c491` passed 63 of 64 cases. Its new suggestion expiry assertion expected a raw closure; the HTTP route wraps that result in `closedDecision`. The corrected targeted test passed, with the same expiry and no-new-revision checks. The final candidate tree `25056803d97c094778dd536e3e29dd8bb261ccab` differs from `e325c491` only in that test assertion, the incomplete saved comparison summary, and its browser assertion. The summary now shows diagnostics without synthetic zero counts. The affected mobile journey and final build passed.

The broader Chromium run passed five of six cases. The named-view journey reached its existing 220-second test deadline at the historical Restore request after the concurrent settings save. Its one isolated rerun on `25056803` also reached that deadline, earlier in the two concurrent settings-save requests. The checked settings preview had appeared; neither save response was captured before teardown. Both traces are retained. Neither establishes the cause of the timeouts or qualifies the full journey. No integration or rollout.

The manager's matched Windows run on baseline `e5d6f4b` also reached the unchanged 220-second deadline, earlier at the phone View options tap. The same journey passed in 1.3 minutes on the [hosted Ubuntu baseline](https://github.com/rore/keir-demo-app/actions/runs/52930175008). The Windows timeouts do not distinguish the candidate from the baseline. The manager started the [hosted Native app verification](https://github.com/rore/keir-demo-app/actions/runs/52935975386) on branch `verify/sdk-comparison-adoption`, commit `17281275e9bbb293158fd494f5c1c8d4d09da45c`, containing exact reviewed tree `25056803`. The manager owns the hosted result and any integration.

## Result review

Agent technical review: independent GO for exact tree `25056803d97c094778dd536e3e29dd8bb261ccab` on `e5d6f4b`, patch SHA-256 `aba4b89d964050ad25c621ccde89608805d409349482e2502d6588c5141b3af4`. The architect verified all 88 installed SDK files, final native checks, each label consumer and exact replay behavior.

Reviewed revision: Daymark `17281275e9bbb293158fd494f5c1c8d4d09da45c` contains that exact tree.

Verification adequacy: Independent Node checks passed late expiry, the two cutoff transitions and Restore. Independent 390px Chromium verified both labels and both incomplete summary states. [Hosted attempt 1](https://github.com/rore/keir-demo-app/actions/runs/52935975386/attempts/1) passed Node (979 passed, 12 skipped), Chromium (108 and 317 passed), all three required JVM cases, and the two-person named-view journey (1.7 minutes). It finished in 9m00s including queue and setup, with 23m04s summed job time.

**Integrated:** Daymark [`1728127`](https://github.com/rore/keir-demo-app/commit/17281275e9bbb293158fd494f5c1c8d4d09da45c) is on `main`. No rollout.
