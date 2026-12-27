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

**Plan review:** Agent technical review: independent GO on `22e0620`; see Plan review below.

**Approvals:** The owner selected “Integrate and update (Recommended)” in the Daymark rollout form. This authorizes committing and pushing the reviewed patch, waiting for exact hosted CI, taking a verified backup of current data and settings, and briefly restarting only Daymark with rollback ready. No live provider calls.

**State:** Ready for review
<!-- agent-workflow:end -->

## Plan review

The reviewer confirmed that the existing SDK switch and verified Daymark projections suffice. Reset the pane when its decision key changes or the pane is no longer available. Preserve archived history, earlier confirmation readback, and the existing stop and approval guards. Cover the comparison before and after approval, including lost-confirmation readback, and ensure stopping Live returns to Draft.

## Implementation

Shared Studio now makes a distinct verified live rule available beside a saved draft. The view defaults to the new proposal or saved draft when the decision changes. The browser suite checks both versions' examples and keyboard navigation, plus the existing actions after approval and a lost confirmation response.

## Verification

The production build and 19 focused Chromium tests passed offline. In Personal and Team at 1440px and 390px, Draft opened by default after confirmation and reload. The same switch showed the verified version 1 and checked draft version 2 with their own examples and actions. Keyboard focus stayed on the switch. Switching did not mutate saved work, send an API mutation, compile or call the provider. The approved Team replacement and the earlier Personal rule's lost-confirmation readback and stop also passed.

Four of those checks cover historical recovery: prepare again without the assistant, exact legacy confirmation readback at both widths, and rejection of an unrelated receipt in favor of exact paged history.

## Result review

Agent technical review: independent GO with no blockers on Daymark `22e0620`, Studio blob `a2c51901f1b9458daa00d0acc0f1e6918ba70da7` and browser test blob `33434008cbcdffd7cce501d61d02d3f3be84535f`. The reviewer checked archived and recovered views, unverified state, and approval and stop guards. In an isolated browser walkthrough in both scopes at both widths, an approved replacement reopened on Draft, Live showed the earlier rule, and switching issued no mutations or provider requests. Team Stop returned to Draft; Personal activation removed the redundant switch.

## Delivery

Daymark `0705877` contains the two reviewed blobs and passed [full hosted CI](https://github.com/rore/keir-demo-app/actions/runs/52139220587): 947 Node and 401 Chromium checks. The owner's approval was verified against the original OpenCode form.

The build staged from the commit matches the reviewed assets byte for byte, and all eight distribution checks passed. The candidate and rollback build `6397d78` served their own assets and read all three accounts from the same isolated copy. Integrity and foreign keys passed, and database and settings bytes were unchanged.

The backed restart now serves the exact `0705877` assets. All 38 tables, schema and settings matched the fresh backup, and all three accounts could read saved work. Equipment loans stayed on version 1 with version 2 checked and unapproved. Both versions and discussion history were preserved. The previous build and its launch metadata are retained for rollback. No live provider calls were made for this fix.
