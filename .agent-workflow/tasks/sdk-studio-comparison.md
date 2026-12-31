# Compare Studio proposals against the version edited

<!-- agent-workflow:start -->
**Outcome:** Studio identifies what a proposal changes against the version actually edited.
**Target:** Core authoring SDK and default Studio.
**Scope:** Expose exact proposal comparison provenance and show resolved settings and collection presentation differences.
**Constraints:** Preserve saved evidence, existing decision checks, host authorization and native behavior.
**Completion criteria:** Given different Live, Draft and existing Proposal versions, a new proposal compares against the recorded source after reload. Settings-only and limit-only changes are visible. Missing or unauthorized baselines never appear as exact comparisons.
**Requirement baseline:**
{"source":"work-record-initial","outcome":"Studio identifies what a proposal changes against the version actually edited.","scope":"Expose exact proposal comparison provenance and show resolved settings and collection presentation differences.","constraints":"Preserve saved evidence, existing decision checks, host authorization and native behavior.","completion_criteria":"Given different Live, Draft and existing Proposal versions, a new proposal compares against the recorded source after reload. Settings-only and limit-only changes are visible. Missing or unauthorized baselines never appear as exact comparisons."}
**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:authoring-sdk-host-boundary"}],"pull_requests":[]}
**Risk:** Elevated
**Complexity:** Moderate
**Reason:** SDK state projection, public types and evidence presentation affect the basis for user decisions.
**Discovery:** `authoring-sdk/index.mjs` resolves the actual edit source and fences a pending proposal to its owner, current draft and selection. Its public view discards the edit source. `studio/index.tsx` assumes Draft before Live and compares only rule prose. Editing an unsaved offer replaces the prior offer, so its baseline cannot be recovered from the current Draft.
**Material assumptions:** Live and Draft baselines can be projected only through the existing visible and admitted state. An unsaved Proposal requires a bounded snapshot of its comparison facts. If either claim fails, omit the unavailable comparison and reassess before changing any authority or persistence guarantees.
**Plan:** Record the applied baseline kind and exact ID when a Send produces a proposal. Use an exact visible revision for Live and Draft; for an edit of the pending Proposal keep only its old display facts, without cases, compiled bytes, approvals or nested prior offers. Use the admitted Draft only when it was actually supplied as the ordinary prior context. Return comparison facts only with the admitted pending proposal. Older proposals lack provenance and must not be attributed to a guessed version. Teach default Studio to label the actual source and render resolved settings and collection group, order and limit differences; show Live separately through the existing version switch. Keep the new field optional for custom clients and out of confirmed revisions and evidence identity. Leave case projection, Undo, Restore and Daymark adoption for their own existing Phase 3 acceptance.
**Verification plan:** Extend the packaged SQLite and clone lifecycle control with different Live, Draft and successive Proposal versions, reload and refusal cases. Render default Studio for unchanged rule prose but changed settings or limit, with the recorded labels and no invented baseline. Verify other sessions and stale offers cannot read the saved proposal facts, and check/approval/selection still use the same identity. Type-check the SDK and exercise its headless package without React.
**Plan review:** Agent technical review: independent GO on Core `2cfdf21` and plan blob `4cf7d8df23b703d74c51550eb991e87fb32dc472`. Compare only the exact admitted source and project a single bounded predecessor outside the proposal source. Test owner/session, stale state, replay, legacy offers, prior context and removal before the unchecked save. Render resolved settings and presentation independently of rule text.
**Approvals:** Not required at this risk level.
**State:** Ready to implement
<!-- agent-workflow:end -->

This is the first shared Studio slice of [the host-boundary plan](../../docs/internal/authoring-sdk-host-boundary.md#3-share-settings-evidence-and-decision-screens). Daymark's current-format adoption can progress independently. The SDK change introduces no new decision action.

## Baseline evidence

An isolated server render with the installed `9080d3e` SDK and runtime used distinct Live and Draft IDs, identical rule text and different settings and limits. The proposed screen said “What changes from version draft-2” and “The rule reads the same as before.” It displayed neither the resolved setting nor the limit. This reproduced the presentation gap through `@keir/authoring/studio`. Redline classified the planned SDK paths as gray with no boundary violations.

## Implementation

The offer stores one comparison reference outside its source and confirmation drops it before the first save. When an edit replaces an unsaved offer, it keeps one bounded snapshot of the predecessor's rule descriptions, settings and presentation. The admitted view reads from the same store snapshot and shows no guessed baseline. The default Studio keeps the active revision separate from the comparison and displays configuration changes even when the rule text is unchanged.
