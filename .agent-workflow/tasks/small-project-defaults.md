# Keep routine Keir changes small

<!-- agent-workflow:start -->
**Outcome:** One owner can finish a routine change with focused verification and self-review.
**Target:** Core and Daymark development instructions and shared risk policy.
**Scope:** Align existing role guides, development loop and repository instructions. Classify presentation components and browser specs for routine work.
**Constraints:** Preserve required independent and human reviews, protected behavior and coverage, release checks, existing edits and authority limits.
**Completion criteria:** Routine examples qualify for self-review. Mixed and consequential changes retain escalation. Both repositories point to the same guidance.
**Requirement baseline:** {"source":"user-request","outcome":"One owner can finish a routine change with focused verification and self-review.","scope":"Align existing role guides, development loop and repository instructions. Classify presentation components and browser specs for routine work.","constraints":"Preserve required independent and human reviews, protected behavior and coverage, release checks, existing edits and authority limits.","completion_criteria":"Routine examples qualify for self-review. Mixed and consequential changes retain escalation. Both repositories point to the same guidance."}
**Relationships:** {"schema_version":1,"sources":[],"pull_requests":[]}
**Risk:** Elevated
**Complexity:** Large
**Reason:** Red policy path with advisory architecture review. Two repositories, no product change.
**Discovery:** A browser readiness fix alone required two reviews. The shared guide already calls for self-review, but unclassified files have an Elevated floor.
**Material assumptions:** The installed workflow supports narrow blue paths and mandatory judgment above that floor. Keep uncertain paths gray.
**Plan:** Add only `src/web/MoreRow.tsx`, `src/web/StudioComposer.tsx`, `src/web/rule-changes.ts`, `tests/e2e/studio-more.spec.mjs` and `tests/e2e/studio-visual-polish.spec.mjs` to blue for presentation and equivalent test maintenance. Escalate submission guards, rule comparison facts, authority, contracts, evidence meaning and protected coverage including no-write, provider and approval assertions. Keep other specs and controllers gray. Align ownership, specialist involvement, release timing, authorization and local role lookup in existing guides. Stop after focused policy and guidance checks.
**Verification plan:**
- Classification → compare old and new Redline outcomes for MoreRow with studio-more, a mixed controller edit, unknown paths, protected studio-business-understanding, deletion and contract specs and policy routing. Walk through a weakened assertion and changed submission guard. Run the checker against both complete diffs.
- Guidance → inspect scoped diffs, linked role paths, existing edits and whitespace.
**Plan review:** Agent technical review: see Plan review below.
**Approvals:** User requested the consolidated simplification. No change to product behavior.
**State:** Ready for review
<!-- agent-workflow:end -->

## Plan review

Agent technical review: Independent governance plan review and scope correction at Core `6a68b54` and Daymark `076123e` confirmed Elevated/Large. Replaced the browser glob with exact paths and added the requested mixed-path, guard and protected assertion checks. Retained gray for `tests/e2e/studio-business-understanding.spec.mjs` because it tests approval while proof is pending.

## Implementation

Targets: Core `agent-redline-policy.yaml`, `roles/{shared,manager,developer,designer,documentation}.md`, `docs/internal/workflow/current-process.md` and both repositories' `AGENTS.md`. Preserve the pending manager and process edits.

Added five exact blue paths and aligned the development loop and ownership. The change affects future classifications only. The original readiness test stays gray.

Aligned design and documentation review triggers and both role entry points. No product, CI or deployment changes. No roadmap item affected.

## Evidence

Core `6a68b54` and Daymark `076123e`. Policy schema passed. Comparing every tracked Daymark path with the old policy found exactly the five planned gray-to-blue changes. MoreRow with studio-more is eligible for Routine/Simple. Adding Studio.tsx keeps an Elevated floor. Business-understanding, project deletion, supported-rule contract and an unknown spec stayed gray. Policy routing stayed red.

Judgment check: selector maintenance preserves the assertion. Changing the submit guard escalates. Dropping a protected no-write assertion also needs explicit user approval. Redline alone cannot assess these edits. Checked all eight role mappings, local links, existing edits and whitespace. Real-use adoption has not been observed.

## Result review

Agent technical review: Independent review of both staged diffs and the classification reports accepted the changes subject to citing the plan review above. Citation added. The architecture label remains advisory in shadow mode.
Reviewed revision: 7a471dc981e78e0d65df9fd2ae4d2ec0f6632800db19c3874ba89b620041ad35 (combined guidance and policy snapshot).
Verification adequacy: The routine pair was blue, the mixed controller edit gray and policy routing red. Both guides preserve independent review, approval for weakened obligations and release checks. No product changes.
