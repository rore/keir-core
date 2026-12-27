# Milestone 1: Author, preview and activate a saved Personal review

<!-- agent-workflow:start -->
**Outcome:** Two people author materially different saved Personal reviews in Daymark through the same integration and preview their checked drafts before choosing which revision to put in use.

**Target:** Core compiler and both runtimes, Authoring SDK and Daymark. Starting revisions: Core `79b999e`, Daymark `0705877`.

**Scope:** Milestone 1 only: read-only evaluation, exact checked outputs, one active Personal review per person, preview and native Tasks rendering.

**Constraints:** Keep Core and the SDK domain-independent. Daymark owns authentication, authorized data, task semantics, native persistence and UI. Preserve existing selections and automation. Use isolated demo data and packaged dependencies.

**Completion criteria:** Two distinct Studio-to-Tasks journeys at desktop and mobile widths. Verified Live stays selected until explicit activation. Preview and reading send no provider request and create no task, workflow event or effect receipt. The same artifacts and failure cases agree across Java and Node. Show a working Daymark demo.

**Requirement baseline:**
{"source":"docs/internal/user-defined-workflows.md#1-author-and-preview-a-personal-review","outcome":"Two people author materially different saved Personal reviews in Daymark through the same integration and preview their checked drafts before choosing which revision to put in use.","scope":"Milestone 1 only: read-only evaluation, exact checked outputs, one active Personal review per person, preview and native Tasks rendering.","constraints":"Keep Core and the SDK domain-independent. Daymark owns authentication, authorized data, task semantics, native persistence and UI. Preserve existing selections and automation. Use isolated demo data and packaged dependencies.","completion_criteria":"Two distinct Studio-to-Tasks journeys at desktop and mobile widths. Verified Live stays selected until explicit activation. Preview and reading send no provider request and create no task, workflow event or effect receipt. The same artifacts and failure cases agree across Java and Node. Show a working Daymark demo."}

**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:response-projection-consumer"}],"pull_requests":[]}

**Risk:** High

**Complexity:** Large

**Reason:** New public lifecycle and schema, compiler/runtime compatibility, checked-output evidence, and per-person saved selection and preview across both repos.

**Discovery:** Core admits Event reports and pre-commit Decisions. Decisions have a closed ALLOW/DENY result and a mandatory zero-write ceiling. Reuse that ceiling and the existing binding, preparation and invocation APIs without treating a review as an event or permission decision. The SDK must distinguish checking exact returned fields from checking that a scenario merely ran.

**Material assumptions:** Use existing nominal identity slots and closed model records for the first review. Admit no capabilities in the Daymark review model. Settings editing, dynamic groups, portable text matching, simulated effects and Apply once remain in their later milestones.

**Plan:** Review the proposed `REQUEST / ON_READ / EVALUATION` lifecycle, explicit zero-write enforcement and package compatibility first. Establish fresh invocation identity, deadline and fail-closed typed readback. Then verify two rules through one generic SDK review path and one Daymark Personal review path using the fixture in the technical brief. Build the Daymark journey on the real compiler and runtime before expanding.

**Verification plan:** Shared Java/Node cases cover the same artifacts, bounded declared reads, invalid mixed lifecycle, guarded-write rejection, malformed inputs and outcomes, missing authorization and expiry. Examples catch wrong visibility, dropped exclusion and reversed precedence. In Daymark, one account authors a revision that reverses which section wins for a task missing both tags and a date, while both sections stay populated. The task moves only after activation. Verify distinct reviews through the same integration, scoped records, no writes during preview or read, reload, desktop/mobile and failure without disrupting Tasks.

**Plan review:** Independent technical and applicable human plan reviews pending.

**Approvals:** Owner authorized starting the six milestones, with a working Daymark demo for each. Contract-level plan review, paid provider checks, package release and changes to the running demo follow their applicable approvals.

**State:** Blocked
<!-- agent-workflow:end -->

The public lifecycle and compatibility contract needs technical review before schema changes. Align the first Daymark journey in parallel on disposable data.

## Contract proposal for review

- Use `REQUEST / ON_READ / EVALUATION` with the existing protected invocation: `event.id` is a fresh per-item request ID, `event.source` is the authorized record's host-defined identity, and `requestKey` remains an opaque host key. The host authorizes both enumeration and result disclosure. Core validates the input, typed identity, deadline and output, and enforces declared READ limits and zero possible writes at compilation, preparation and dispatch.
- Reuse the closed record and runtime outcome. Only a validated, on-time `COMPLETED` result with empty effects is usable. Denied, invalid, expired and cancelled runs cannot become hidden rows. Use a single prepared handle per pinned revision with fresh contexts, one authorized snapshot and an overall cap/deadline. Daymark starts without any capability calls.
- Keep source, lowered artifact, model fingerprint, descriptor and invocation shapes where possible. Review whether a versioned additive DCM extension with an exact new producer pin suffices or needs a distinct format/profile. Keep the earlier compiler, runtimes, archived approval bytes and preparation packet unchanged. Qualify old and new packages explicitly.
- The SDK uses host declarations to describe returned fields and verify independently fixed expected outputs; it does not import Daymark's task predicates, labels or data. Daymark supplies the section order, authorized record projection, checked draft preview, per-person selection and Tasks renderer. Show and test the user-authored precedence change before broader grouping, editable settings or any effect milestones.

For the precedence check, the draft moves the task missing both fields from **Missing tags** to **Missing due date**. Untagged dated and tagged undated tasks stay in their own sections, so both sections remain populated. Check the draft and preview that exact movement while Tasks still uses Live; approve and turn on separately, then reopen Tasks and verify the movement. Keep the second account's unrelated review unchanged.
