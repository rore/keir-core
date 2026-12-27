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

**Plan:** Add `REQUEST / ON_READ / EVALUATION` to DCM `/4` only. Reuse the existing compiler/runtime zero-write checks, prepare/invoke APIs and outcome. Pin a new compiler producer and preparation packet for evaluation. Extend generic review and mutation checks to exact evaluation outputs, then wire one Daymark Personal review page to Studio preview and normal Tasks. See Plan review for the contract and interaction details.

**Verification plan:**
- Shared compiler and runtime contract → installed Java and Node conformance for the same artifacts, bounded reads, invalid lifecycle, guarded writes, malformed data, missing authorization and expiry.
- Checked outputs and precedence → installed SDK evaluation smoke and the Daymark examples; reject dropped exclusions, missing overlap, reversed precedence and incorrect section placement.
- Two distinct saved reviews and read-only preview → Daymark desktop and mobile acceptance, including scoped project resolution, exact draft and Live selection, one placement change only after activation, recovery after reload and failed evaluation without disrupting Tasks.

**Plan review:** Agent technical review: architect approved the contract direction and verification on Core `79b999e`; the final plan requires a new producer and packet edition so unsupported authoring paths fail closed. Designer reviewed the Daymark journey on `0705877`. See Plan review below.

**Approvals:** Approved by user 2026-12-27: "don't ask me for approvals. i approved driving this feature set, meaning i approved everything concerning it"

**State:** Blocked
<!-- agent-workflow:end -->

## Plan review

The architect confirmed that the existing invocation APIs and effect ceiling are sufficient. The designer recommended one Personal review page reachable from Tasks or Studio. The plan below adopts those findings. The installed Core 0.5.2 Node runtime accepts the retained event model and rejects the new lifecycle tuple.

- Use `REQUEST / ON_READ / EVALUATION` with the existing protected invocation: `event.id` is a fresh per-item request ID, `event.source` is the authorized record's host-defined identity, and `requestKey` remains an opaque host key. The host authorizes both enumeration and result disclosure. Core validates the input, typed identity, deadline and output, and enforces declared READ limits and zero possible writes at compilation, preparation and dispatch.
- Reuse the closed record and runtime outcome. Only a validated, on-time `COMPLETED` result with empty effects is usable. Denied, invalid, expired and cancelled runs cannot become hidden rows. Use a single prepared handle per pinned revision with fresh contexts, one authorized snapshot and an overall cap/deadline. Daymark starts without any capability calls.
- Keep source `/3`, artifact and scenario `/4`, descriptor recipe `/3`, and the existing invocation shape. Give DCM `/4` its own entrypoint schema branch without widening `/3`. Require `keir-compiler-java/0.6.0` for every artifact bound to a model that declares evaluation, including artifacts for sibling hooks. Reject `0.5.0` with an evaluation-bearing model at preparation. Prove the old compiler and both old runtimes reject the new model, and retain existing producer tuples for old models. Test mixed old and new packages and keep published bytes and approvals unchanged. The producer identity is independent of package versions.
- Pin a new preparation edition and manifest for evaluation semantics and review. The old packet could miss the checks for returned values, so both the SDK convenience API and the separate components Daymark uses must refuse it for evaluation. Preserve edition 3 bytes and old approval readback.
- The SDK uses host declarations to describe returned fields and verify independently fixed expected outputs. Keep one evaluation invocation per synthetic example step and retain the existing invocation evidence guard. Daymark supplies the section order, authorized record projection, checked draft preview, per-person selection and Tasks renderer. Check the final ordered IDs in Daymark separately. Show and test the user-authored precedence change before broader grouping, editable settings or any effect milestones.

For the precedence check, the draft moves the task missing both fields from **Missing tags** to **Missing due date**. Untagged dated and tagged undated tasks stay in their own sections, so both sections remain populated. Check the draft and preview that exact movement while Tasks still uses Live; approve and turn on separately, then reopen Tasks and verify the movement. Keep the second account's unrelated review unchanged.

From Tasks, open **Personal review** across the user's authorized Personal projects and default to Live. Studio's **Preview draft** opens the same page at the exact checked draft. Back restores the originating Tasks or Studio view. Keep Proposal, Draft and Live distinct; never substitute Live results for a missing draft. Show section, task, project and the reason the rule placed it there. Distinguish an empty collection, all hidden, an incomplete scan and unavailable results. Keep ordinary Tasks usable. Verify both widths, keyboard navigation, reload and stale-version readback.

## Implementation

Core owns lifecycle admission in the compiler's `Dcm`, Java runtime's `Artifact` and `KeirRuntime`, Node runtime validation and execution, the `/4` schema, compatibility rules and shared conformance. The SDK owns `authoring/` review and examples, `authoring-sdk/` packet selection and lifecycle integration, and its preparation instructions. Daymark owns its review model, selection and snapshot services, Studio and Tasks integration, and native/browser fixtures. The release check will install independently packaged builds and compare the published baseline before combining the changes.

The published Core 0.5.2 compiler and both runtimes accept the retained stock event model and reject the whole model after adding an evaluation entrypoint, including compilation targeting its unchanged sibling event. The compiler and Java runtime were tested from checksum-verified release archives; the Node runtime was the verified Daymark installation. Daymark started the host and UI work against `0705877`; package-dependent acceptance remains open.

The unpublished Core `0.6.0` package candidate from `41472f5` passed the installed checks: 132 complete outcomes in each runtime, unchanged retained artifact bytes, and exact `0.6.0` bytes for evaluation, its sibling and a no-call evaluation. Runtime SHA-256: `ee519725c5ffda9cd65c197e128c95aa796223e0e92859553e584b2e801f7805`. `d4b4e4c` restores the edition-3 language reference to its exact pinned bytes. The SDK will carry the new language guidance in its new packet.

Daymark's no-call return has the same keys for every row. Require `visible`, `sectionId` and `reason`, with empty strings for the fields that apply only to visible rows. Verify all three values in synthetic examples; only visible results with a reviewed section and a reason reach the UI. The packaged compiler produced three hand-authored artifacts (weekly, priority, and revised weekly) against the same Daymark model. Installed Java and Node matched all 18 complete outcomes on six tasks: weekly 4 shown / 2 hidden, priority 5 / 1, and exactly one changed placement in revised weekly. All effects were empty.

Daymark's [storage and navigation checkpoint](https://github.com/rore/keir-demo-app/commit/7b447faf4ebebbf929d7c652770870c0021fa9bb) preserves the verified patch from `0705877`. Its build, 103 storage/runtime-boundary checks and four fixture-backed navigation checks passed. The SDK reuses the case wire and requires exact outputs and one recorded invocation per evaluation step. An optional checked `view` carries the entrypoint, its section field and ordered section IDs and labels; the source digest binds it to the checked revision.

The SDK compiler wrapper now requires the producer for the entire trusted model, including sibling hooks. A probe using the packaged compiler and batch launcher reproduced the exact retained, evaluation and sibling artifacts and rejected swapped pins. `authoring-sdk/smoke.mjs` carries this check for the installed SDK candidate.

The architect found an indentation error in the hosted package receipt step. The corrected step generated the 132-outcome receipt from the existing verified artifacts and smoke log, matched all five file hashes, and rejected an incomplete outcome count. The original step failed to parse.

The architect's Core review covered `7313a96..d4b4e4c` and found no compiler or runtime blocker. The reviewer verified the Core candidate and edition-3 hashes and reran nine Node evaluation and 13 package checks. `27188d5` fixes the hosted receipt step. The contract now distinguishes a pre-commit operation attempt from an on-read per-item request and authorized subject. The packages-only workflow still targets the historical build; use full scope or the pinned verifier for the current candidate.

The unpublished SDK `0.1.3` archive from `7b85fed` (SHA-256 `0f5ea2026042c4b1b1be30a9c150c67250b7a841f6210dedf9a7402d3a39f67c`) passed the installed lifecycle smoke with Core `0.6.0` from `41472f5`. It rejected an edition-3 packet for evaluation, incomplete results, reversed precedence, omitted overlap and missing invocation evidence. It preserved checked section order through activation and blocked a later reorder of saved bytes. The retained lifecycle and exact single/batch artifact checks also passed. Edition 3's manifest and payloads are unchanged; 51 retained authoring checks passed.

The [Daymark review candidate](https://github.com/rore/keir-demo-app/commit/56665c3ad628f6663f62fc8f2693381ed9c4746c) contains the verified packages. Two isolated browser checks passed using scripted provider replies and real compilation and evaluation. They cover two accounts, exact draft preview and reload, the placement change only after **Turn on**, foreign and superseded revision rejection, malformed-result counts, and no task, event, receipt or provider activity on reads. The combined technical and rendered UX reviews use this exact snapshot. Retained test failures from the broad run still need focused triage.

The retained suite caught two masked host diagnostics after definition resolution moved ahead of host plan validation: an occupied selection and invalid notes. `7759689` restores host validation before resolution while still requiring the evaluation packet and case checks before compilation. Both installed SDK smokes passed, including the validation-order regression. The corrected unpublished SDK archive SHA-256 is `52e51cfdd0e8e00bd6a8321d0ccf2675cfe2e9bde455465eb5ac700a13b2a361`; Core and edition-4 pins are unchanged. Daymark is replacing its SDK candidate and rechecking the affected paths.

The designer found no UX blocker on the exact `56665c3` tree. The rendered review covered desktop, mobile and short landscape, exact draft selection and restored Studio focus and input. Six retained mini-app examples and 19 retained native guard/effect checks passed on focused serial reruns after timing failures under load. Remaining deadline-related tests are still being checked.

Independent combined review reproduced two blockers on `56665c3`: the scripted provider received Someday's ID outside the real request, and a proposal with inline precedence predicates could pass without an overlap example. A fabricated ID passed checks but left the real Someday task visible. Daymark owns scoped resolution of named Personal projects and a provider fixture that uses only the actual request and tool results.

The superseding unpublished SDK from `4da4e6a` (SHA-256 `d91ca04586104a614bf9ae5f0478f876392ffd7216dc6b17caf3a954d0d53332`) passed both installed smokes. The new edition-4 manifest pin is `sha256:e54e53967e75e7e833d6d44b6dc280c552cc6abd2394afbdd6e3e67a242180ab`. Named and parenthesized inline precedence both reject a suite without the overlap; inline with the overlap passes. Edition 3 remains byte-identical, and 51 retained authoring tests passed. The last eight retained shared-runtime checks passed serially, in addition to the six example and 19 native checks. Daymark will rerun the two exact diagnostic failures on the new archive and prove authorized project resolution before the focused combined re-review.

The second independent reviewer confirmed the precedence issue on `56665c3`, including the first pair of a four-section chain. They also found that Studio did not show which labels were attached to individual section IDs, and a runtime upgrade would invalidate a Live review's pin. The SDK exposes label and ID together in revision review, keeps the visibility condition in the wording, and adds the four-section check. Daymark owns the corresponding Studio rendering and stable definition pin.

The unpublished SDK from `731e5b9` passed both installed smokes. It rejects missing first-pair overlap in a four-section rule and shows deliberately swapped labels next to their exact section IDs in the checked rule. SDK archive SHA-256: `fd0fb08048f0e6d9639e8e5308096527e5e4d6ab2a57b08de77caaf0af9f13c8`; edition-4 pin: `sha256:fc680ec0c1dcb135011c014f66ea39a6fe22f500423965d8d96cdc981ed050ed`. This supersedes all earlier SDK candidates. Daymark's project-resolution check on the earlier SDK already rejected invented IDs and passed both retained diagnostics. Daymark is combining that correction with the presentation and definition-pin follow-ups on the new archive for the focused result review.

The [corrected Daymark checkpoint](https://github.com/rore/keir-demo-app/commit/6b83ba3b29591d046fab95b92a6f31fec1cb6001) passed its build, 17 focused Node checks and both isolated browser cases on the qualified SDK archive. This is the exact tree under focused independent re-review. It tests project-name resolution from provider-visible context, rejection of invented IDs, the exact label-to-ID mapping in expected and observed examples, and readback with compatible runtime metadata. The earlier candidate remains recoverable. Integration and a persistent isolated demo are pending.

Focused re-review confirmed exact section labels, the stable runtime pin and scoped project lookup. Two findings block integration: negated predicates and branching in a selected clause could hide an untested overlap; and project renames could leave the saved rule's wording and decision token stale. The SDK checks both outcomes of the later predicate while the earlier choice wins and rejects unsupported nested choices. Daymark is correcting the display and decision freshness without changing the stored project ID, revision or evidence.

Both installed smokes passed for SDK `74782dc`, including ordinary and negated conditions and the nested-choice refusals. SDK SHA-256: `704291c2724c71b55bacf2b0dca78307cb03376bb98ea0cdf571bc7877f5a7d3`; edition-4 pin: `sha256:e2b6d5730e7a5626513de47554cc32977e363059c0f02d1aba1936a77b6f0ee0`. Edition 3 and Core bytes are unchanged. The independent precedence recheck and Daymark's rename correction are pending. The earlier verified checkpoint can be tried on separate synthetic data with a scripted response; it does not qualify the pending fixes. To rerun its acceptance from a built Daymark checkout with test Chromium installed: `npm run test:e2e -- personal-review.spec.mjs shared-completion-studio.spec.mjs -g "two people author distinct|Personal Studio checks and replaces a native task save rule" --workers=1`.
