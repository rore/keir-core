# Report collection matches below the display limit

Source: [Authoring SDK host boundary, Phase 1](../../docs/internal/authoring-sdk-host-boundary.md#1-close-the-safety-and-comparison-gaps).

<!-- agent-workflow:start -->
**Outcome:** Comparing Live and Draft collections reports when a record starts matching below the limit or stops matching from below the limit.

**Target:** Keir Core authoring SDK.

**Scope:** Collection comparison implementation, public declaration, and focused comparison tests.

**Constraints:** Preserve one primary result per record, shared-snapshot validation, failure and unprocessed precedence, display entry and exit, cutoff displacement, group movement, relative order and incomplete-result semantics. Integration and Daymark consumers are separate assignments.

**Completion criteria:** Hidden-to-below-cutoff and reverse transitions receive distinct row changes and counts even with a fixed winner and unchanged totals. Neither counts as display entry or exit. An incomplete projection keeps the comparison nondefinitive.

**Requirement baseline:**
{"source":"docs/internal/authoring-sdk-host-boundary.md#1-close-the-safety-and-comparison-gaps","outcome":"Comparing Live and Draft collections reports when a record starts matching below the limit or stops matching from below the limit.","scope":"Collection comparison implementation, public declaration, and focused comparison tests.","constraints":"Preserve one primary result per record, shared-snapshot validation, failure and unprocessed precedence, display entry and exit, cutoff displacement, group movement, relative order and incomplete-result semantics. Integration and Daymark consumers are separate assignments.","completion_criteria":"Hidden-to-below-cutoff and reverse transitions receive distinct row changes and counts even with a fixed winner and unchanged totals. Neither counts as display entry or exit. An incomplete projection keeps the comparison nondefinitive."}

**Relationships:**
{"schema_version":1,"sources":null,"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Simple

**Reason:** SDK paths are gray under Redline, and the change adds caller-visible comparison facts within one existing API.

**Discovery:** `compareReviewCollections` receives distinct `HIDDEN` and `BELOW_CUTOFF` states from projection. The two directions currently fall through to `unchanged`; projected counts alone miss a net-zero swap. The separately exported `compareReviewRows` has no cutoff state.

**Material assumptions:** A below-cutoff record already has a known match; only its display placement is limited. `definitive` applies to the whole comparison. If the projection conflates unknown matches with hidden records, return to planning before classifying these transitions.

**Plan:** In `authoring-sdk/review-comparison.mjs`, add `newlyMatchedBelowCutoff` for `HIDDEN` to `BELOW_CUTOFF` and `noLongerMatches` for the reverse. Add the two count keys and declare both collection-only changes in `authoring-sdk/review-comparison.d.mts`, documenting their meaning and the incomplete flag. Keep the existing primary classification order and leave `compareReviewRows` unchanged.

**Verification plan:**
- Directional row changes and exclusive counts, including a net-zero swap with equal hidden and cutoff totals → `review-collection.test.mjs` with projected collections.
- Nondefinitive results and preserved failure, unprocessed, displacement, order and shared-snapshot behavior → `review-collection.test.mjs`; preserved row-only comparison → `review-comparison.test.mjs`.
- Workflow record and affected paths → workflow checker with fresh push-mode Redline evidence.
- Candidate identity matches across the private SDK manifest and lockfile → parse both files and check the three version fields.

**Plan review:** Agent technical review: independent plan review against Core `4c30a03` (see Plan review below).

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

## Plan review

GO. The review confirmed both exact directional cases, which follow failure and unprocessed precedence and give each ID one primary category. Incomplete comparisons remain diagnostic only. The implementation retains the coordinated category names and tests equal hidden and below-limit totals with an unchanged winner.

## Implementation

Base: `4c30a035746c05ed3c8d883474f19dd32594fdbc` (`origin/main`). Branch: `feat/sdk-host-boundary-comparison`. The implementation touches `authoring-sdk/review-comparison.mjs`, `authoring-sdk/review-comparison.d.mts` and `authoring-sdk/test/review-collection.test.mjs`.

The net-zero swap regression reproduced the bug before the classifier change: all three rows counted as unchanged despite both directional transitions. The implementation adds exactly those two cases to the existing classifier and declares their contract on the existing subpath.

The manager separately authorized a metadata-only addition: set `0.1.3-boundary-safety` in `authoring-sdk/package.json` and the two root version fields in `authoring-sdk/package-lock.json`. This gives the combined private candidate a distinct identity while preserving the previous archive and the reviewed runtime plan. Both paths have the same gray Redline floor. The manager handles archive assembly and integration.

## Evidence

- `node --test authoring-sdk/test/review-comparison.test.mjs authoring-sdk/test/review-collection.test.mjs`: 12 passed on the comparison source in this change. The new assertions cover matching totals, unchanged winner, exact exclusive row classifications, incompleteness in either direction, and failure and unprocessed precedence.
- Parsed both SDK metadata files and verified that the manifest is private and all three root version fields equal `0.1.3-boundary-safety`. `git diff --check` passed.
- Fresh push-mode Redline: gray on all five SDK paths, no boundary violations. The workflow checker passed the planning and risk predicates. Independent result review is the remaining gate.

## Result review

Agent technical review: independent GO on the exact SDK change, including directional classifications, failure precedence, diagnostic-only incomplete results and the private package identity.

Reviewed revision: `872232d57b287f2708847d4a90a3288eff2f2baa`.

Verification adequacy: 12 source tests cover the exact transitions, fixed winner, count-neutral swap, precedence and incomplete cases. The isolated `0.1.3-boundary-safety` archive built from that revision passed all 16 installed tests, including the task and paper fixtures. SHA-256: `14f2cd20d61e3b1f8b2e1bba0f7790e149fad873d0d41327d430922f7078eeac`. The 62 retained compiler, packet and Studio files matched the prior archive byte-for-byte. Daymark adoption is a separate assignment.
