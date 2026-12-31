# Make Keir authoring reusable across hosts

**Proposed implementation plan.** Reviewed Core `b8b9d4e` and Daymark `775100b`. The [six milestones](../../roadmap/features/response-projection-consumer.md) demonstrated the workflows. This follow-up asks whether another application can offer them without writing its own authoring logic. The manager owns sequencing and status in the Core roadmap.

**Acceptance test:** Give an application developer the installed packages, a domain model and a working native operation. They should be able to add a new supported customization through Studio without writing a prompt, defining a provider tool, generating Keir source, grading examples, or implementing a revision or retry algorithm. A new request within the declared capabilities should require no application code change.

## Ownership

| Keir supplies | The host supplies |
| --- | --- |
| Generic conversation, tool schemas, discovery, editing, preparation, verification, diagnosis and bounded correction | Authorized DCM bytes and [factual semantics](../specs/host-semantics.md), scoped names and references, provider configuration and spending limits |
| Independent example comparison, coverage, revision identity, decision eligibility and reusable Studio controls | Safe example setup, operations, actual observations, native constraints, authorized data projections and application layout |
| Collection projection, comparison, preview classification, exact plan checks and bounded run coordination | Authentication, human decisions, storage, transactions, target versions, original keys, atomic receipts and reconciliation |

The [optional Node SDK](decisions/0001-repositories-and-runtimes.md) owns reusable authoring. Keep React optional and runtime-only use independent. DCM and semantics describe what is possible. The host must still implement its guarantees. A model reply, passing check or preview grants no authority.

## Findings

The SDK already owns `runAuthoringTurn`, `miniAppAuthoringHandler`, compilation, `verifyProposal`, comparison and effect coordination. Daymark consumes those packages. The installed Booking fixture passed all six fixed-model tests with scripted replies and the real compiler and runtime. Keep both the simple `createAuthoring()` path and the component path on that implementation.

The following gaps need work:

- **Authorization and bounds.** With in-memory SQLite, `createAuthoring().command()` persisted `disable` when `authorize()` resolved to `false`. The documented callback throws on denial. Collection evaluation also ignored `false` from authorization and snapshot validation. A caller could append a second record after the bound of one was checked and change `complete` to true. These are SDK integration hazards. Daymark uses throwing guards.
- **Comparison.** A two-record collection limited to one showed the same winner while the matched count changed from one to two. Both directions between `HIDDEN` and `BELOW_CUTOFF` were classified as unchanged and Daymark filters those rows out. Expiry during final snapshot validation or authorization still produced a definitive result, including for an empty snapshot.
- **Authoring.** An offline Daymark request offering only `parcel.save` still told the provider to discuss Daymark tasks and projects. `src/team-authoring-turns.mjs` extends the prompt and edit schema, protects defaults and prior examples, and recognizes one linked-task combination. `src/host-semantics.mjs` gives model-selection and construction instructions. `src/feasibility-catalog.mjs` repeats generic collection proof rules. This conflicts with the [unknown-host design](keir-authoring-design.md).
- **Integration.** Daymark publishes `PersonalReview` versions 2 and 3. Each model passed construction alone; together the fixed path rejected `/host/models/1`. The component path resolves by model digest and hook. Daymark also converts saved source back into provider arguments in `src/mini-app-authoring.mjs` and duplicates semantics compatibility in `src/host-semantics.mjs`.
- **Revision and review.** `src/extension-lifecycle.mjs:prepareReviewSettings` and `src/shared-completion-authoring.mjs` supply the no-AI revision workflow. The default SDK Studio compares proposals against Draft first and lacks the edit source identity in its public state. A synthetic render with different limits and settings said “The rule reads the same as before” and showed neither difference.
- **Apply once.** Daymark's `src/task-impact-preview.mjs` pins one packaged tag program. This demonstrates safe execution of a configurable action. Authoring a different manual rule, approving it and consuming that exact revision remains unproved.

## Delivery order and exit checks

### 1. Close the safety and comparison gaps

**Core SDK first, then Daymark consumers.** Cover `index.mjs`, `review-collection.mjs`, `review-comparison.mjs`, declarations and both comparison screens.

- Treat an explicit `false` like a thrown denial wherever the SDK checks authorization or freshness. Preserve successful `void` callbacks. Cover initial denial, revocation after an await, replay, pre-dispatch and pre-append checks. Denial must prevent further disclosure, dispatch and mutation. Keep synchronous and asynchronous contracts explicit.
- Capture bounded records and completeness before the first await. Prevent later mutation of nested inputs or coverage. Validate the clock and check the deadline after the last authorization, including the host's final paired comparison check. At the deadline return incomplete; stale or unauthorized snapshots must reject. Test empty, duplicate, late and mutated snapshots.
- Report “Now matches, below the limit” and “No longer matches” separately from entering or leaving the displayed list. Preserve one primary result per record, failure precedence, cutoff displacement and relative ordering. Check counts and rows through Live/Draft and the Studio summary. Incomplete comparisons cannot justify a definitive decision.

### 2. Put the authoring method in the SDK

**One change across the shared SDK path and Daymark adapter.** Capture the existing parcel, Team and Personal requests before moving behavior. Keep the advanced adapter for dynamic scope.

- Generate instructions, tools, example requirements and repair guidance from the authorized declarations. Share exact edit targeting, frozen changes across correction, default preservation, prior example input protection and retained-source preparation. Derive relationship diagnostics from declared links. Remove the superseded Daymark prompt suffixes, schema wrappers and special-case diagnosis. Keep project lookup, privacy filtering, native validation and business labels local.
- Rewrite semantics and isolation facts as descriptions of timing, defaults, supported inputs, fixed presentation, outcomes and guarantees. Preserve hidden-rank rules, missing-value behavior, failed reads and project exclusions. Keep request-specific choices in requests and regression cases. Retain existing evidence and historical readers when guidance changes.
- Reuse one resolver for authorized model versions keyed by exact digest and hook. Keep one selected program per hook. Reject ambiguous or stale choices. Share compatibility checks without requiring the authoring packet for native execution. Avoid a second catalog API.
- **Pass:** replay the same supported edits through both entry paths. A parcel-only request contains no Daymark instructions, fields or tools. Exercise renamed and withdrawn capabilities, both review versions, an ambiguous reference and an unsupported request. Confirm identical eligibility, no leaked private settings, one diagnosed correction at most, no duplicate Send after recovery, and no silent weakening of expectations.

### 3. Share settings, evidence and decision screens

**Start a small paper host here** using the [existing installed examples](../../examples/authoring/). Implement the first collection and settings edit alongside Daymark. Move common decisions into existing SDK modules as each consumer adopts them.

- Offer a supported settings-only edit using exact Live or Draft identity. Preserve executable bytes and `bundleDigest`. Bind resolved settings, `configDigest`, examples, view and evidence to a fresh revision. Reuse only agreeing verified expectations for identical inputs and relevant pins. Ask about unresolved outcomes before evaluating. Never derive expectations from observed answers.
- Share eligibility, comparison facts and offer provenance. Show the actual edit baseline and identify Live separately. Show resolved settings, grouping, ordering, limit and expected versus observed membership in default Studio and expose the same facts to custom UI. Keep native choice lists, secret handling, extra coverage policy, authorization and atomic storage in the host.
- **Pass:** Live A, Draft B, edit A and then edit an unsaved proposal. Verify the labelled comparison after reload, including a settings-only and limit-only difference. Exercise stale edits, conflicting expectations, simultaneous decisions, Undo, explicit approval, activation and exact Restore. No provider calls for settings, preview, decisions or recovery. Preserve old approvals and host-specific stricter checks.

### 4. Connect authored manual actions to Apply once

**Use the existing manual hook and one target-bound tag write.** Author a genuinely different condition in Studio that the current settings cannot express. Compile, verify positive and negative examples, approve the revision, preview it on an exact selection, then require separate human confirmation. Never grant general task updates or fabricate lifecycle events.

Carry the approved artifact, model, consumer, semantics, configuration and revision through simulation and dispatch. Bind the reviewed operation, arguments, delta and target versions. Reject changed authority or intent before writing. Preserve historical plans, dispatch-disabled reconciliation and the original receipt key. Keep native conditional writes and atomic receipts in the host.

**Pass on disposable stores only:** prove a second authored condition without adding host code. Test a substituted artifact, changed settings, stale and newly matching targets, duplicate confirmation, cancel, restart, Resume and unknown commit. Reconcile the original receipt once. A failed or incomplete preview cannot start a run.

### 5. Verify the integration cost and remove duplication

Finish the same journey in the paper host: authored grouped view, typed edit, Live/Draft comparison, authored annotation action, preview, confirmation and restart recovery. Use only exported APIs from matching installed archives. No Daymark imports, private package paths, local prompt, candidate codec, example grader or copied decision logic. Reuse Booking, shared-loop and planned-task controls. A scripted provider proves integration mechanics; record live assistant acceptance separately when authorized.

Record setup steps, required host callbacks and remaining host code by responsibility. For each duplicated rule, remove it or identify the native guarantee that requires it. Update the public types, current package instructions and both assistant guides. Verify a headless consumer without React. Preserve Personal and Team automation, account isolation, named views, Equipment loans and historical replay.

**Stop when the second host can add another supported customization by changing only its request and examples.** No new language feature, deployment, package publication or external integration is required for this proof. Follow the [existing risk and review process](workflow/current-process.md); obtain applicable approval for authority changes, paid calls and rollout.
