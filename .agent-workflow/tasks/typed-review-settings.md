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

**Material assumptions:** The host can capture and recheck one bounded authorized task projection and both exact selected revisions. The first configured Daymark review edits only excluded projects; term and match-mode controls wait until a checked rule uses them. A trusted adapter reports the configuration used by the runtime; observations do not prove that an untrusted host ran the program.

**Plan:** Add an opt-in configured format and prepare programs against an immutable settings snapshot. Preserve artifact identity separately from configuration identity. Require a witness from the executing handle for checked evidence. In Daymark, approve a configured successor, edit its values without compilation or AI, and compare it with Live on one authorized snapshot. See Plan review for the exact boundaries.

**Verification plan:**
- Exact typed settings and retained compatibility → packaged compiler and shared Java/Node conformance for configured and existing artifacts.
- Immutable configuration evidence and independent expectations → installed SDK cases with the same artifacts, cases and outputs but different settings, plus a multi-hook configuration fixture.
- Save, compare, activate and restore → two isolated Daymark accounts, one exact added row in Draft, no provider/task writes on comparison, stale edit/decision rejection, restart and exact restoration.

**Plan review:** Agent technical review: the architect approved implementation against Core `f793544` and Daymark `23a369b`, with the configured tuple, exact execution witnesses, and paired empty/nonempty exclusion checks below.

**Approvals:** Approved by user 2026-12-27: "don't ask me for approvals. i approved driving this feature set, meaning i approved everything concerning it"

**State:** Ready to implement
<!-- agent-workflow:end -->

## Plan review

- Use `keir/4`, `keir-dcm/5`, `keir-artifact/5`, `keir-scenario/5` and producer `keir-compiler-java/0.7.0` for configured programs only. Keep descriptor recipe `/3`, the existing CEL profile and `keir-mini-app/1`. DCM `/5` names the trusted settings record in `params`. Source and artifact carry `params: {type, defaults}`, with the same record type; scenario `/5` supplies complete values as `given.params`. Reserve the `params` root only in the new format. Preserve older source identifiers, packet editions 3 and 4, and retained artifact bytes.
- Reuse closed DCM fields and bounded lists. For the first review, `params.excludedProjects` is a list of up to eight nominal project IDs. Support the existing Boolean, String, enum and bounded list types without introducing a matcher. Materialize defaults once when a revision is made. Preparation requires complete resolved values, validates and copies them, and exposes `params` alongside `input`. Leave invocation signatures and protected bindings unchanged. Reject settings input on legacy preparation. A configured mini-app prepares all hooks against the same exact schema (including referenced field types and defaults) and snapshot; reject partial or mixed bundles.
- Derive `configDigest` from canonical schema and resolved values in the executing handle. Keep `bundleDigest` over the exact artifacts. Bind configuration, bundle, view, model/semantics, host execution pins and scope to the execution identity. Bind the source, fixed cases, exact revision and evidence to approval. Check the observed digest on every invocation used as evidence and again on saved readback, even if artifacts, case and returned facts otherwise match. A request-supplied digest is not evidence.
- Prepare one reviewed successor to the hard-coded Personal rule and keep its predecessor readable. A settings-only edit creates an unapproved revision with unchanged artifact bytes. Run the existing expectations first; report conflicts and accept only explicit expectation edits or cancellation. The empty exclusion list makes dropping the exclusion equivalent. Prove that condition's sensitivity with fixed included/excluded examples at separately witnessed configurations, while the current revision still needs its own exact check. Recheck project authority on save, check, decision, restore, use and disclosure. Preserve exact IDs across renames. Restore a previously activated eligible revision with its original complete values; reject stale writes, decisions and lost authorization.
- Capture one bounded authorized task snapshot and logical time with both revision/configuration pins and selection generation. Pair by stable ID, use one overall deadline, and retain failed and hidden outcomes. Compare in this order: failure, newly visible/hidden, section moved, reordered by the item's ordering key or policy, unchanged. A shift caused only by another item entering is not a reorder. Show reason and placement changes, counts and partial results. Recheck the scope, data and selection before disclosure. Preview changes neither selection nor approval.

First prove wrong-configuration rejection and empty exclusions with real packages, then verify the editor. After deterministic checks, update the usual Daymark demo with a verified backup and run independent live authoring there. The owner approved this rollout and live acceptance for all six milestones. Package publication remains separate.

## Implementation

Daymark accepted the host slice and is tracing the existing review, selection and snapshot paths. The SDK now rejects missing or mismatched configuration witnesses on each observed invocation and checks saved witnesses again before approval and selection. It also classifies paired review rows without treating a shift from another entrant as a reorder. Both focused checks and the two retained SDK smokes passed with the changes layered on the installed Milestone 1 packages. Configured artifact admission and an end-to-end check against the new runtimes are still pending.

The pinned edition-5 packet parses settings only for published configured models and uses current host labels for `params` fields. The SDK build loads all three preparation editions, and 53 packet and review checks passed. The Daymark comparison will authorize exact Live and checked Draft revisions, evaluate both on one snapshot, and recheck identity and scope before returning paired outcomes.

The SDK now passes complete settings to configured runtime preparation and isolation using the agreed API. It materializes defaults only for a new proposal, checks saved evidence against the prepared configuration, and sends values to the observer without sending the expected witness. The retained installed smokes and three focused SDK checks passed. The configured installed smoke is ready to run when Core supplies the compiler and runtime: it checks unchanged artifact bytes, the independent exclusion expectation, and rejection of a stale witness with identical facts.

Daymark's observer now takes the resolved settings and reports the witness from the actual invocation. Its 16 retained archive and API checks passed. The configured SDK smoke also checks that a saved case with an otherwise passing result cannot approve a draft if its invocation witness belongs to another configuration. The SDK build passed; these configured cases still need the installed candidate packages.

First-use acceptance now includes the user's report that “Personal review” is unclear and the feature is hard to find, understand, create and configure. After the live authoring correction, get an independent Claude UX review of the real journey and use it to improve discovery, naming, setup, preview and editing. Evaluate “Task views” as the entry label. Verify that a first-time user can tell what the feature does and what to do next without knowing Studio or internal IDs. Preserve the saved-work and activation boundaries.

The combined SDK loads the same precedence checker for new unconfigured and configured evaluations. Edition 5 pins the corrected checker as well as the existing settings wire and reader; editions 3 and 4 remain byte-identical. Source records the selected candidate's preparation pin, not the widest guide available in a mixed catalog. Both configured readers loaded the exact assets.

Core `25fbe95` reports 208 Java and 541 Node passes. Its installed compiler and both runtimes matched 132 retained and six configured complete outcomes per runtime. The combined installed SDK passed the configured and retained evaluation smokes against those exact packages: empty exclusions reveal the item without changing its artifact, and matching facts cannot pass with a wrong configuration witness. SDK archive SHA-256: `9952c30cfd13463e91a7d07e3be4e614846dd61f2c2bf6210b454652f81d45ba`; runtime archive SHA-256: `efc4079947ec62b35c995bb4dd54785956a7f9d8dbd2b5d1ca57f6f46372ef52`. These are unpublished candidate packages. The Daymark comparison now traverses both sides over one snapshot and records late or unevaluated rows separately. Package adoption, settings editor and exact restart restore remain open.

The installed configured and retained evaluation smokes also passed after the shared checker gained visibility-aware repair hints. That SDK candidate SHA-256 is `89bbe66b14d2dac9f3ccd38c657400b5a525b3d5dc8ccc25f7cfb8f721c3073f`. Use this candidate for Daymark; the runtime archive is unchanged.
