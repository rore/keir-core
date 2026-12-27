# Milestone 2: Edit typed settings and compare Live and Draft

<!-- agent-workflow:start -->
**Outcome:** A person edits the excluded projects in a saved Personal review without another assistant call. They see exactly which authorized task enters the draft before deciding what to put in use.

**Target:** Core compiler and Java/Node runtimes, Authoring SDK and Daymark. Starting revisions: Core `f793544`, Daymark `23a369b`.

**Scope:** Typed settings separate from record input and protected host arguments, immutable settings revisions and evidence, Daymark settings editing and read-only comparison on one authorized snapshot, plus a multi-hook fixture.

**Constraints:** Keep Core and SDK domain-independent. Daymark owns project authorization and persistence. A values-only edit preserves compiled bytes. Preserve milestone 1 and earlier approvals, use isolated data and installed packages, and keep text matching, collection ordering and effects in their later milestones.

**Completion criteria:** Remove Someday without AI and see one task enter Draft while Live remains unchanged; restore the original approved settings after restart. Reject stale edits, approvals and witnesses from another configuration. Preserve independent expectations and prove two hooks share one settings revision.

**Requirement baseline:**
{"source":"docs/internal/user-defined-workflows.md#2-edit-typed-settings-and-compare-versions","outcome":"A person edits the excluded projects in a saved Personal review without another assistant call. They see exactly which authorized task enters the draft before deciding what to put in use.","scope":"Typed settings separate from record input and protected host arguments, immutable settings revisions and evidence, Daymark settings editing and read-only comparison on one authorized snapshot, plus a multi-hook fixture.","constraints":"Keep Core and SDK domain-independent. Daymark owns project authorization and persistence. A values-only edit preserves compiled bytes. Preserve milestone 1 and earlier approvals, use isolated data and installed packages, and keep text matching, collection ordering and effects in their later milestones.","completion_criteria":"Remove Someday without AI and see one task enter Draft while Live remains unchanged; restore the original approved settings after restart. Reject stale edits, approvals and witnesses from another configuration. Preserve independent expectations and prove two hooks share one settings revision."}

**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:response-projection-consumer"}],"pull_requests":[]}

**Risk:** High

**Complexity:** Large

**Reason:** Public language and invocation compatibility, configuration-bound evidence and approval, and a new saved-data revision and comparison path.

**Discovery:** The current expression environment starts with `input`. Protected bindings belong to capability arguments. The mini-app bundle digest pins artifact bytes and must stay stable across values-only edits. Current case observations bind bundle and case digests; an equal result alone cannot identify which values ran.

**Plan:** Pending independent contract review. Reuse the closed value types and existing per-revision store where they fit. Settle the settings wire, backwards compatibility, shared revision identity and same-snapshot comparison before editing the runtime or lifecycle.

**Verification plan:**
- Exact typed settings and retained compatibility → packaged compiler and shared Java/Node conformance for configured and existing artifacts.
- Immutable configuration evidence and independent expectations → installed SDK cases with the same artifacts, cases and outputs but different settings, plus a multi-hook configuration fixture.
- Save, compare, activate and restore → two isolated Daymark accounts, one exact added row in Draft, no provider/task writes on comparison, stale edit/decision rejection, restart and exact restoration.

**Plan review:** Requested a clean-context architect review of the M2 contract; no implementation has started.

**Approvals:** Approved by user 2026-12-27: "don't ask me for approvals. i approved driving this feature set, meaning i approved everything concerning it"

**State:** Blocked
<!-- agent-workflow:end -->

## Planning

Waiting for the settings contract review, including versioning of the source/model/artifact and invocation forms and the exact claim about which values each observation used. Milestone 1 is integrated. Package publication and changes to the running demo remain separate.
