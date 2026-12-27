# Daymark historical tag evidence

<!-- agent-workflow:start -->
**Outcome:** Prevent Personal task examples from claiming a native match when noncanonical tags made a historical scenario behave differently.

**Target:** Daymark retained task-effect checks and saved sample readers. Owning feature: [Checked authoring review](../../roadmap/features/checked-authoring-review.md#follow-up).

**Scope:** Reject noncanonical scenario input for new checks, flag affected historical sample evidence, and require native-shaped inputs for new approval, activation or restore.

**Constraints:** Preserve exact stored scenarios, reports and receipts. Preserve the rule already selected and its pinned native execution. Use isolated data and no paid calls. Keep this separate from the approved Proposal / Live rollout.

**Completion criteria:** Case and space variants of two tags cannot pass as a four-tag scenario. Canonical two-tag and four-tag controls check their distinct native outcomes. Affected stored evidence stays readable and flagged, cannot authorize a new choice, and does not change the existing selection.

**Requirement baseline:** {"source":"work-record-initial","outcome":"Prevent Personal task examples from claiming a native match when noncanonical tags made a historical scenario behave differently.","scope":"Reject noncanonical scenario input for new checks, flag affected historical sample evidence, and require native-shaped inputs for new approval, activation or restore.","constraints":"Preserve exact stored scenarios, reports and receipts. Preserve the rule already selected and its pinned native execution. Use isolated data and no paid calls. Keep this separate from the approved Proposal / Live rollout.","completion_criteria":"Case and space variants of two tags cannot pass as a four-tag scenario. Canonical two-tag and four-tag controls check their distinct native outcomes. Affected stored evidence stays readable and flagged, cannot authorize a new choice, and does not change the existing selection."}

**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:checked-authoring-review"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Moderate

**Reason:** The same recorded evidence feeds new decisions and existing native execution, so changing the historical verifier would silently alter a selected rule.

**Discovery:** `task-effect-simulation.mjs` shape-checks the decision input but forwards tags verbatim to the runtime. Native task save uses `normalizeTaskTags`. Legacy proof matching is also used by `extension-lifecycle.mjs` and native event admission in `data.mjs`.

**Material assumptions:** A scenario represents the input at the hook, after native normalization. Existing selection and pinned events continue using their historical verifier; new decisions must not use affected evidence.

**Plan:** Share one canonical-input predicate with preflight and saved-suite inspection. Keep the historical verifier exact. Expose a read-only warning instead of a current match, and deny new approval and selection of affected revisions using existing lifecycle guards.

**Verification plan:** Canonical versus noncanonical inputs → real simulator and native save regression. Old report visibility and blocked new choices → saved lifecycle fixture with exact report preserved. Existing selection and pins → compare selection bytes and execute the retained rule through native task save.

**Plan review:** See independent technical review below.

**Approvals:** The owner selected “Merge and update (Recommended)” for the exact reviewed tag patch and approved combining the two fixes in the same backed Daymark restart.

**State:** Ready for review
<!-- agent-workflow:end -->

## Plan review

Agent technical review: GO at `4caa02c`. Require canonical tag input for forward checks and new choices. Keep the exact historical proof verifier for existing native execution and flag affected retained evidence without altering its rows.

## Implementation

The new scenario preflight rejects raw tag lists that cannot reach the native hook. Current draft decisions and restore choices now exclude this evidence; existing native selection authority still checks the original saved artifact and evidence. Studio labels affected history and keeps original results in technical details.

A read-only audit of a verified demo copy found two affected sample runs on two revisions. One had a recorded pass. Neither revision was selected.

## Evidence

The build and 50 focused simulator, evidence, and lifecycle checks passed. Eight Chromium checks passed across retained Studio views; the final historical label change also passed its focused Chromium regression. The numeric guard regression reproduced the historical four-entry false pass, rejected those inputs for new checks, distinguished canonical two and four tags, blocked new decisions from the historical proof, and verified that native use and exact stored rows remained intact. On a read-only copy of the demo database, both affected runs were flagged and retained their original recorded result.

## Result review

Agent technical review: independent GO after correcting the retired authoring eligibility response and marking the historical results consistently in the active and saved views.

Reviewed revision: Local Daymark patch based on `4caa02cd1ed2e3c5548be273bc548238c123271e`, SHA-256 `3200c3f36885cafe39debb9fcf621add19a39c137d4dc86eb3276cc3fa77dba2`.

Verification adequacy: Native and simulator outcomes, approval and selection fences, immutable saved rows, and actual Studio readback are covered.

The approved patch is on Daymark `main` at `1b2144f8df7491e12b434fbc6aea30199ef2d913`. The exact staged build flagged both affected reports on a verified copy and preserved the database bytes. [Hosted verification](https://github.com/rore/keir-demo-app/actions/runs/52112739421) passed. The demo now serves the combined build after the [backed rollout](daymark-proposal-switch.md#evidence), with all saved data and settings preserved.
