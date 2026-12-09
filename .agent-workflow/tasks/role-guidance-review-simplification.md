# Simplify Keir role guidance

Identity: `agent-workflow:role-guidance-review-simplification`. Base: `e9bc9b9ee86bb8c138a02df622ca21ef1dd67b70`.

<!-- agent-workflow:start -->
**Outcome:** Routine work has no extra role-level plan review. The manager guide stays focused on responsibilities.

**Target:** Shared and manager roles used by Core and Demo.

**Scope:** Update `roles/shared.md`, `roles/manager.md`, `docs/releasing.md`, and this Work Record.

**Constraints:** Preserve risk-based reviews, final acceptance, visual design handoffs, Daymark release checks, team roles, and existing authority limits.

**Completion criteria:** The shared guide sends plan reviews through the existing risk-based workflow and retains a concrete final check. The manager guide links the release steps and retains ownership of design handoffs, pickup, acceptance, and authorized delivery.

**Requirement baseline:**
{"source":"Owner request following https://claude.dev/blog/unhobbling-agent-harnesses/","outcome":"Routine work has no extra role-level plan review. The manager guide stays focused on responsibilities.","scope":"Update `roles/shared.md`, `roles/manager.md`, `docs/releasing.md`, and this Work Record.","constraints":"Preserve risk-based reviews, final acceptance, visual design handoffs, Daymark release checks, team roles, and existing authority limits.","completion_criteria":"The shared guide sends plan reviews through the existing risk-based workflow and retains a concrete final check. The manager guide links the release steps and retains ownership of design handoffs, pickup, acceptance, and authorized delivery."}

**Relationships:**
{"schema_version":1,"sources":[],"pull_requests":[]}

**Risk:** Elevated
**Complexity:** Simple
**Reason:** Fresh shadow Redline reports GRAY for the role guides. The workflow, review gates, and product behavior are outside scope.

**Discovery:** The shared guide adds a general independent plan review to Agent Workflow's risk-based reviews. The active manager guide also carries Daymark checks and repeats visual guidance already owned by the designer. Core's release guide already links to the demo runbook and has a Daymark rollout step.

**Material assumptions:** The final check belongs in the existing result review. Daymark's release requirements, including those in the active guide, must remain explicit in the linked release instructions. Stop if the change would waive a required review, handoff, or release check.

**Plan:** Remove the blanket plan-review wording; keep the final check against the requirement, signatures, and call sites. Consult the architect on unresolved design questions. Shorten the manager's design, pickup, and delivery bullets using the existing designer guidance and Collection process. Move the packaged rollout and configured-provider acceptance details into the existing release guide. Preserve concurrent edits when applying the result to the primary Core checkout.

**Verification plan:**
- Review rules and ownership → Compare the exact diff with the active guides and risk-based workflow.
- Preserved acceptance → Compare the release and design links with the checks they replace.
- Scope and readiness → Check paths, links, whitespace, Redline, and the Work Record. Obtain independent plan and result reviews. No product test or live run is needed for this prose change.

**Plan review:** Agent technical review: independent PLAN GO against the pinned base, active role guides, current process, and release guide. Preserve required reviews, visual handoff, actual pickup, release verification, and unrelated shared-guidance edits. The reviewer's Relay lookup was unavailable; the review was delivered by the native tool.

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

## Implementation

The shared guide delegates plan reviews to the risk-based workflow and keeps the concrete final check. The manager guide links to the designer for practice and to the existing release guide for rollout acceptance.

## Evidence

The scoped diff passed local link and whitespace checks. Fresh shadow Redline is GRAY with no boundary violations. The Work Record resolver and pre-result checker passed. Guide blob IDs on the pinned base: manager `ae842a4170370d9f355e0358f0b6b512156826ab`, shared `6b99db3b388408ebaa28b6d9ae2cb178a04c5dfe`, release `832fb21046f5dc5d0355cd54540699e276ba7138`.

## Result review

Agent technical review: Independent RESULT GO. The scoped diff removes the extra plan review, preserves the final check and manager duties, and keeps the live-provider and saved-work checks explicit in the release guide.

Reviewed revision: All three guide blobs in Evidence match the reviewed diff on the pinned base.

Verification adequacy: The reviewer checked the diff against the active Core guides, including the unpublished provider requirement, and confirmed the focused checks are sufficient for this prose-only change. Preserve unrelated unpublished guidance in the primary checkout.
