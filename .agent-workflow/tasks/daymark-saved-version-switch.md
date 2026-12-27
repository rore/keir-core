# Keep Daymark's Live / Draft switch after confirmation

<!-- agent-workflow:start -->
**Outcome:** Compare the verified live rule with a saved replacement draft before deciding whether to turn the draft on.

**Target:** Daymark shared Studio, based on `22e0620`.

**Scope:** Personal and Team saved-rule navigation and its browser regressions.

**Constraints:** Keep the SDK archive, decisions, storage, native execution and running demo unchanged. Verify offline.

**Completion criteria:** After confirmation and reload, Draft is the default and verified Live remains available at 1440px and 390px. Switching shows each version's behavior and examples and preserves its existing actions. It sends no mutation or provider request. A single available version has no switch.

**Requirement baseline:**
{"source":"docs/internal/authoring-sdk-stabilization.md","outcome":"Compare the verified live rule with a saved replacement draft before deciding whether to turn the draft on.","scope":"Personal and Team saved-rule navigation and its browser regressions.","constraints":"Keep the SDK archive, decisions, storage, native execution and running demo unchanged. Verify offline.","completion_criteria":"After confirmation and reload, Draft is the default and verified Live remains available at 1440px and 390px. Switching shows each version's behavior and examples and preserves its existing actions. It sends no mutation or provider request. A single available version has no switch."}

**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:checked-authoring-review"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Simple

**Reason:** Shared Studio and the affected browser tests are gray. Saved approval and stop controls must remain reachable on the correct panes.

**Discovery:** Shared Studio already receives the verified live selection and replacement draft after confirmation, but it only keeps the switch while an offer is displayed. Personal and Team then use separate disclosures for Live.

**Material assumptions:** Reuse the current verified live projection and actions. A historical proposal or earlier saved-receipt view keeps its existing read-only behavior.

**Plan:** Base the switch on the available distinct panes. Key the view choice to the current offer or saved revision so a new proposal opens on Proposal and a new confirmation opens on Draft. Render Live through the existing live section and preserve existing stop and draft decisions.

**Verification plan:** Extend the existing Personal and Team browser tests after confirmation at both widths, including reload, keyboard navigation, exact live and draft examples, and no writes or provider dispatch from a switch. Rerun the earlier-live stop and replacement tests.

**Plan review:** Pending.

**Approvals:** Offline follow-up to the approved stabilization comparison behavior. Integration and demo rollout are separate.

**State:** Ready to implement
<!-- agent-workflow:end -->
