# Lean Keir development

<!-- agent-workflow:start -->
**Outcome:** Make quick, focused iteration the standing default for Core and Demo.
**Target:** Shared Keir working guidance.
**Scope:** Edit roles/shared.md and docs/internal/workflow/current-process.md.
**Constraints:** Preserve required reviews, coverage, release checks and unrelated edits.
**Completion criteria:** One owner, focused checks, reuse and one release per coherent outcome are explicit at role entry and in the workflow.
**Requirement baseline:** {"source":"work-record-initial","outcome":"Make quick, focused iteration the standing default for Core and Demo.","scope":"Edit roles/shared.md and docs/internal/workflow/current-process.md.","constraints":"Preserve required reviews, coverage, release checks and unrelated edits.","completion_criteria":"One owner, focused checks, reuse and one release per coherent outcome are explicit at role entry and in the workflow."}
**Relationships:** {"schema_version":1,"sources":[],"pull_requests":[]}
**Risk:** Elevated
**Complexity:** Simple
**Reason:** Shared role guidance is unclassified.
**Discovery:** A seven-line prompt edit took a full 21-minute qualification. The next two refusal messages took 10.9 seconds to check locally.
**Material assumptions:** Existing risk floors and release obligations still apply. Stop if a rule would waive them.
**Plan:** Replace generic advice with one owner per outcome, focused service checks, bounded escalation and batched release verification. Cut status traffic and duplicate reviews.
**Verification plan:**
- Persistent defaults → inspect both guides, link, role coverage and preserved edits.
- Scope and governance → check exact diff, whitespace, Redline and record. No runtime change.
**Plan review:** Agent technical review: independent read-only GO on this record and the primary guides. Keep required checks and review the combined result.
**Approvals:** Not required at this risk level.
**State:** Ready for review
<!-- agent-workflow:end -->

Implementation scope: the two guidance files above and this record.

## Evidence

All mapped roles load the shared guide directly or via developer.md. Both guide links resolve. The documented Daymark command selected and passed one test in 0.21s. Shadow Redline: gray, no boundary violation.

## Result review

Agent technical review: Independent GO on the two guide edits against the current main reference.
Reviewed revision: 64dab45eba73cddd07b08a1fe778914944439b42 (shared), 0053b9026daa0efe9ccdef03a7701c47b165bde5 (process).
Verification adequacy: The mapped guides, working example and links cover this guidance change. Required review and release checks remain.
