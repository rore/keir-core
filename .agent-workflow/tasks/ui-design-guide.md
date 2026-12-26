# UI design guide

`agent-workflow:ui-design-guide`

<!-- agent-workflow:start -->
**Outcome:** Give designers concise defaults for usable screens.
**Target:** keir-core
**Scope:** roles/designer.md and this record.
**Constraints:** Preserve role boundaries and accessibility. No product changes.
**Completion criteria:** Practical guidance for layout, wording, interaction, recovery and rendered review fits in 400 words.
**Requirement baseline:**
{"source":"work-record-initial","outcome":"Give designers concise defaults for usable screens.","scope":"roles/designer.md and this record.","constraints":"Preserve role boundaries and accessibility. No product changes.","completion_criteria":"Practical guidance for layout, wording, interaction, recovery and rendered review fits in 400 words."}
**Relationships:**
{"schema_version":1,"sources":null,"pull_requests":[]}
**Risk:** Elevated
**Complexity:** Simple
**Reason:** Redline classifies the standing role guide as gray.
**Discovery:** The existing guide covers Tasks and Studio. W3C WCAG 2.2 and GOV.UK button guidance support visible focus, usable targets and action labels.
**Material assumptions:** Product-specific flows stay in their existing specifications.
**Plan:** Replace the broad style paragraph with short rules and a concrete example. Keep original reference inspection and user review.
**Verification plan:** Guide coverage and length → check word count, links, role mapping, workflow and diff. Independently review the result.
**Plan review:** Agent technical review: independent UI guide plan review, GO. Check hierarchy, action labels, keyboard focus, recovery and narrow and wide layouts.
**Approvals:** User requested the guide update.
**Exceptions:** —
**State:** Ready for review
<!-- agent-workflow:end -->

## Implementation

Replaced broad styling advice with twelve defaults and checks in the existing designer guide.

## Evidence

385 words. Verified the mapping, shared guide link, whitespace and workflow. Reviewed [WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) and [GOV.UK buttons](https://design-system.service.gov.uk/components/button/).

## Result review

Agent technical review: Independent UI guidance review passed. Accessibility checks are concrete and role boundaries remain intact.
Reviewed revision: d18aabda17d02ffb35341b0b95d271a684f48bd4 (designer guide blob).
Verification adequacy: Content review and repository checks cover this guidance-only change.
