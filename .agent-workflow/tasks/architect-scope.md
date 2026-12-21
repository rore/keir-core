# Keep architecture focused on the user's goal

Identity: `agent-workflow:architect-scope`. Base: `944ecee9aecca70082938811063d04849ef06fa5`.

<!-- agent-workflow:start -->
**Outcome:** The architect routinely questions what is worth building and removes avoidable complexity.
**Target:** Standing architect guidance for Core and Demo.
**Scope:** Edit only `roles/architect.md` and this record.
**Constraints:** Preserve ownership, safety, correctness and required verification. Add no gates.
**Completion criteria:** Challenge scope early and throughout work, identify concrete cuts and act within existing authority.
**Requirement baseline:**
{"source":"Direct user request","outcome":"The architect routinely questions what is worth building and removes avoidable complexity.","scope":"Edit only `roles/architect.md` and this record.","constraints":"Preserve ownership, safety, correctness and required verification. Add no gates.","completion_criteria":"Challenge scope early and throughout work, identify concrete cuts and act within existing authority."}
**Relationships:**
{"schema_version":1,"sources":[],"pull_requests":[]}
**Risk:** Elevated
**Complexity:** Simple
**Reason:** Shadow Redline marks the role guide GRAY. No product change.
**Discovery:** The guide stresses simple implementation but leaves scope challenge and removal of unnecessary work implicit.
**Material assumptions:** Existing assignments and reviews suffice. If the duty needs a new gate or expanded authority, stop and return to planning.
**Plan:** Replace the opening simplification bullet and drop its redundant follow-up. Question the goal, the manager's plan and the architect's own requests. Cut unnecessary work within scope and recommend other cuts to the owner.
**Verification plan:**
- Standing responsibility → Inspect the mapped guide and scoped diff for concrete action and preserved safeguards.
- Scope → Check whitespace, Redline and record validation.
**Plan review:** Agent technical review: independent review of the base, role guides, mapping and workflow accepted the risk and verification plan. Closed its sole finding by naming both reasons to return to planning.
**Approvals:** Not required at this risk level.
**State:** Ready for review
<!-- agent-workflow:end -->

## Implementation

Replaced two overlapping bullets with a scope challenge and concrete action within existing authority.

## Evidence

The mapped architect guide now covers proposal through delivery, both manager and architect recommendations, specific cuts and preserved safeguards. Scoped diff and whitespace checks passed. Shadow Redline: GRAY, no boundary violations.

## Result review

Agent technical review: The independent reviewer verified the plan correction, mapped guide, exact diff and preserved safeguards. The only remaining finding was to record validation.

Reviewed revision: `roles/architect.md` SHA-256 `294158b9630b36a0fedb7e18a9ac5dda7694d248f336f4d6e853e466ed868a79` against the base above.

Verification adequacy: The reviewer confirmed the wording meets the request. With the review recorded, the Work Record checker passed on the reviewed guide (clean, exit 0). No runtime behavior changed.
