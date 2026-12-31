# Author, preview and recover a paper annotation action

<!-- agent-workflow:start -->
**Outcome:** A disposable paper host runs an approved, newly authored annotation rule through exact preview, separate confirmation, apply and restart recovery using installed Keir exports.
**Target:** The independent paper example in Core `examples/authoring/` and the installed authoring and Node runtime packages.
**Scope:** Connect the existing paper annotation action to an SDK-authored rule. Repeat with a second supported request and examples on the same host contract.
**Constraints:** One existing target-bound tag capability. Host owns authorization, exact target versions, confirmation, transactions and receipts. No Daymark code or data, new grants, generic writes, fabricated lifecycle events, paid model calls, publication or rollout.
**Completion criteria:** Independently specified examples pass for the authored rule. Preview and approval write no annotations. Confirmation applies only the exact reviewed changes. Restart reconciles uncertainty by the original receipt key and explicitly resumes remaining targets once. A second customization changes only the request and examples.
**Requirement baseline:**
{"source":"work-record-initial","outcome":"A disposable paper host runs an approved, newly authored annotation rule through exact preview, separate confirmation, apply and restart recovery using installed Keir exports.","scope":"Connect the existing paper annotation action to an SDK-authored rule. Repeat with a second supported request and examples on the same host contract.","constraints":"One existing target-bound tag capability. Host owns authorization, exact target versions, confirmation, transactions and receipts. No Daymark code or data, new grants, generic writes, fabricated lifecycle events, paid model calls, publication or rollout.","completion_criteria":"Independently specified examples pass for the authored rule. Preview and approval write no annotations. Confirmation applies only the exact reviewed changes. Restart reconciles uncertainty by the original receipt key and explicitly resumes remaining targets once. A second customization changes only the request and examples."}
**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:authoring-sdk-host-boundary"}],"pull_requests":[]}
**Risk:** High
**Complexity:** Moderate
**Reason:** This connects an authored and approved program to a native write, even though writes are confined to a disposable fixture and the host's authority is unchanged.
**Discovery:** The installed `paper-review.test.mjs` previews and recovers annotation tags from a precompiled rule. The paper settings fixture authors and checks a grouped view. Neither connects an authored action to the exact reviewed run.
**Material assumptions:** The current tool and checker can prepare the annotation rule against the declared capability. The published SDK and runtime expose the identity and execution data needed to pin it. Stop and return to review if either assumption fails or the seam would widen authority or change durable claims, receipts or keys.
**Plan:** After the paper settings merge, use `createAuthoring()` with a scripted provider and the real compiler. Check isolated positive and negative examples. Use the separately approved and selected artifact through public exports; bind its exact revision, model, consumer, semantics, configuration and evidence to the existing annotation preview and run. Require explicit confirmation of the exact target versions, operation, arguments and delta. Reuse the fixture's SQLite transaction and original-key receipt; reopen with dispatch off for reconciliation, then explicitly Resume. Keep the existing precompiled control and historical pins. Use the same host and bindings for both requests.
**Verification plan:**
- Installed authoring and isolation → checked evidence for positive, negative and already-tagged examples. A rejected or incomplete preview and no confirmation produce zero native writes.
- Exact execution → reject substituted artifact, changed settings, changed authority and duplicate confirmation. A changed target stays stale and a newly matching target stays untouched. Assert exact edits and receipts against independent expected data.
- Recovery and portability → interrupt after a real fixture commit with its acknowledgement lost. Close and reopen SQLite, reconcile the original key with zero dispatches, explicitly Resume, and check one receipt per intended change. Submit a second request with different independently specified examples on the same frozen host contract.
**Plan review:** Independent architecture review pending.
**Approvals:** Explicit human plan approval and separate human result review required.
**State:** Blocked
<!-- agent-workflow:end -->

This is the [authored-action increment](../../docs/internal/authoring-sdk-host-boundary.md#4-connect-authored-manual-actions-to-apply-once). It does not change the [accepted M6 baseline](recoverable-apply-once.md) or adopt packages in Daymark. Implementation waits for the paper settings merge and the plan reviews above.
