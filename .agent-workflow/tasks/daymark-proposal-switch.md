# Daymark Live / Proposal switch

<!-- agent-workflow:start -->
**Outcome:** Inspect the live rule and an unsaved proposal side by side in the same Studio discussion.

**Target:** Daymark shared Studio, based on `b18d826`. Owning feature: [Checked authoring review](../../roadmap/features/checked-authoring-review.md#follow-up).

**Scope:** Version navigation, retention of a valid pending offer after a text reply, and read-only recovery of an unsaved historical offer.

**Constraints:** Preserve host authorization, session and version fences, explicit confirmation, separate approval and activation, and existing history. No paid calls, rollout or publishing in this assignment.

**Completion criteria:** Both scopes can switch between actual live and proposed behavior and examples, including after a text acknowledgment and reload. Switching and chatting do not save, check or activate the proposal; stale or historical proposals cannot be confirmed.

**Requirement baseline:** {"source":"work-record-initial","outcome":"Inspect the live rule and an unsaved proposal side by side in the same Studio discussion.","scope":"Version navigation, retention of a valid pending offer after a text reply, and read-only recovery of an unsaved historical offer.","constraints":"Preserve host authorization, session and version fences, explicit confirmation, separate approval and activation, and existing history. No paid calls, rollout or publishing in this assignment.","completion_criteria":"Both scopes can switch between actual live and proposed behavior and examples, including after a text acknowledgment and reload. Switching and chatting do not save, check or activate the proposal; stale or historical proposals cannot be confirmed."}

**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:checked-authoring-review"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Moderate

**Reason:** Offer continuity touches the state used by confirmation; the existing mutation fences and audit receipts must remain intact.

**Discovery:** `team-authoring-turns.mjs` clears the offer on a text-only turn. `shared-completion-authoring.mjs` separately projects the selected rule and latest draft; `SharedCompletionStudio.tsx` currently links only to the latter.

**Material assumptions:** A carried offer must pass the existing checks before and after the text turn, using the same offer and current lease. If it fails, expose it only as history.

**Plan:** Carry the authoritative offer across successful text replies when its exact base and authority still hold. Link any later confirmation receipt to the original offer message and keep exact confirmation recovery. Project the latest unsaved history independently without confirmation authority. Reuse the rule pane and select the host-verified live version separately from the latest draft.

**Verification plan:** Both scopes and widths → Chromium through normal Studio with scripted provider replies. Exact receipt, stale rejection and no extra rule writes → HTTP and database readback. Existing recovery and separate activation → focused Studio service and Chromium regressions.

**Plan review:** See the independent technical review below.

**Approvals:** User requested the version switch; scope is isolated implementation and verification.

**State:** Ready for review
<!-- agent-workflow:end -->

Fresh Redline classification: gray paths, no boundary violations. Both repositories still have their original remote main revisions for this assignment.

## Plan review

Agent technical review: independent review of the isolated `b18d826` plan. GO with the exact offer rechecked before and after the text turn, its original message ID kept separately from the new confirmation run, and read-only history. Render the host-selected rule and keep draft actions on the saved-draft path.

## Implementation

The shared host keeps the same pending proposal and original message across successful text replies while issuing a new confirmation tuple. Older discussions get a separate read-only projection. The rule pane reads the saved draft and the actual selection separately, including the selected version's pinned examples and existing turn-off controls.

## Result review

Agent technical review: independent GO after resolving two findings. Cached offer status is reconciled by original message ID and digest. A known `UNSAVED` receipt keeps the proposal readable without confirmation. No unresolved review findings.

Reviewed revision: Local Daymark patch based on `b18d8267cd77657eb67e8a284348e015c789e7ef`, patch SHA-256 `b9f43af4c9fe94126a67d0ddb6a267f81bfbeedd9dfbc803c3c1a9849e5b261c`.

Verification adequacy: Chromium covers a carried offer beyond the latest history page, exact receipt recovery, and the selected revision's observed examples. The restart tests cover read-only `UNSAVED` results and reject replay.

## Evidence

The production build, 28 focused Node checks and 17 Chromium checks passed. Chromium covered both scopes at 390px and 1440px and confirmed that chat and toggling did not write a draft, evidence, or an activation. The exact patch is preserved locally pending integration approval. No hosted workflow, rollout, or paid call was run.

The owner selected “Merge and update (Recommended)” for the exact reviewed patch. It is on Daymark `main` at `4caa02cd1ed2e3c5548be273bc548238c123271e`. On a verified database copy, the candidate showed the existing Team live version and the different historical proposal at both widths. The previous build read the same live version. Both served exact assets and left the copied database byte-identical. Browser comparison made no writes and used no provider.

The [first hosted run](https://github.com/rore/keir-demo-app/actions/runs/52109937722) stopped in Node. The frozen retained-work snapshots compared newly added presentation fields, and the page-size fixture lacked the exact offer digest now required for receipt association. The demo remains on the previous build while those checks are corrected and rerun.

The independently reviewed correction changes only the two tests. It keeps original response fields and saved-row protections covered by the frozen fixtures, with new fields covered by the browser and HTTP regressions. All 34 focused retained-work and history-budget tests passed. [Hosted verification for `82bbf64`](https://github.com/rore/keir-demo-app/actions/runs/52111227104) uses the exact approved runtime bytes.

The [`82bbf64` hosted run](https://github.com/rore/keir-demo-app/actions/runs/52111227104) passed. The owner separately approved the [historical tag fix](daymark-historical-tag-evidence.md) and combining the backed rollout. Daymark `main` is now `1b2144f8df7491e12b434fbc6aea30199ef2d913`, with [full hosted verification](https://github.com/rore/keir-demo-app/actions/runs/52112739421) for both changes. The exact staged combined build and `b18d826` rollback both served their staged assets from a verified database copy. The Team comparison passed at 1440px and 390px, both historical tag runs were flagged while retaining their exact recorded outcomes, and the database was byte-identical after readback. The running demo stays on `b18d826` until the combined build is qualified.

The additional local retained-browser run passed ten cases, with one opt-in JVM case skipped. The lost-Confirm paged-receipt case timed out in setup on two local runs. Both hosted suites passed it, including the combined candidate in 5.1 seconds. No assertion or timeout was changed.

The [combined hosted suite](https://github.com/rore/keir-demo-app/actions/runs/52112739421) passed 936 Node and 401 Chromium checks, with 13 Node and two browser skips. The backed restart served the exact staged assets at the usual demo URL. All 38 database tables, schema and Assistant settings matched the fresh backup. All three demo accounts could read saved work. The rehearsed rollback is `b18d826`. No provider calls were made.

A second readback on the fresh cutover backup repeated the exact Live / Proposal comparison in Chromium at 1440px and 390px. The active version and historical proposal remained distinct, and both historical tag reports retained their original recorded results while being flagged. The copied database stayed byte-identical. This used an isolated browser session and made no data writes.
