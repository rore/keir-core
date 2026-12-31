# Milestone 5: Preview effects on selected records

<!-- agent-workflow:start -->
**Outcome:** Show what an exact tag-addition rule would change on selected Daymark tasks and library annotations, using the same admitted artifact as the future manual run.

**Target:** Core SDK, Daymark and the installed paper fixture, starting from the Milestone 4 stack.

**Scope:** Bounded authorized snapshots, isolated native-equivalent simulation, read-only result and detail, completeness and cancellation, and eligibility for separate confirmation.

**Constraints:** No native writes, external effects, production receipts or provider requests during preview. Keep task and library semantics in their hosts. Preview uses fixed, exact settings and executable identity. Sampled, stale, failed, hypothetical or incomplete results cannot authorize Apply.

**Completion criteria:** Show exact changes, already present, exclusions, invalid cases, failures and unprocessed targets on tasks and papers; verify caps, cancellation, expiry and lost permission. Native before/after and contact counters prove isolation. The checked plan never authorizes a different scope or revision.

**Requirement baseline:** {"source":"work-record-initial","outcome":"Show what an exact tag-addition rule would change on selected Daymark tasks and library annotations, using the same admitted artifact as the future manual run.","scope":"Bounded authorized snapshots, isolated native-equivalent simulation, read-only result and detail, completeness and cancellation, and eligibility for separate confirmation.","constraints":"No native writes, external effects, production receipts or provider requests during preview. Keep task and library semantics in their hosts. Preview uses fixed, exact settings and executable identity. Sampled, stale, failed, hypothetical or incomplete results cannot authorize Apply.","completion_criteria":"Show exact changes, already present, exclusions, invalid cases, failures and unprocessed targets on tasks and papers; verify caps, cancellation, expiry and lost permission. Native before/after and contact counters prove isolation. The checked plan never authorizes a different scope or revision."}

**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:response-projection-consumer"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Large

**Reason:** Safety depends on using native-equivalent simulated effects and binding the reviewed result to exact checked inputs.

**Discovery:** Core already supports `EVENT / AFTER_COMMIT / EVENT_REPORT`, one possible write, and isolated `simulation` adapters. Daymark already has native tag validation, an SDK-backed review snapshot and persisted native receipts for other hooks.

**Material assumptions:** A dedicated manual intent can use the existing effect runtime without inventing task-created/completed events. The host can capture an authorized bounded snapshot with stable versions, and the simulated adapter can share the native tag operation's validation and before/after meaning.

**Plan:** Implement the [isolated preview](../../docs/internal/user-defined-workflows.md#5-preview-effects-without-changing-records) against one declared target-bound tag operation. Preserve each invocation's effect evidence separately from the observed difference. Share only bounded preview coordination and its strict completeness checks. Leave scope, records, tag normalization, time, versions and authorization host-owned. Carry the exact observed targets forward to the separate confirmed run.

**Verification plan:**
- Native isolation → query task and receipt tables before and after, count external/provider calls, and check copy-only simulation for every result category.
- Completeness and authority → prove sampled, cancelled, stale, oversize and incomplete previews give no confirmation authority; check detail only under current access.
- Portability → run a fresh installed package in the paper and annotation fixture with independent expected rows.

**Plan review:** Agent technical review: architect's M5/M6 contract review. Independent conditional GO. Use a separate simulation binding for a dedicated manual intent and one target-bound WRITE. Actual before/after facts establish additions. The manual plan must pin the complete current preview. Hypothetical import requires a declared simulation context or an explicit unsupported result and cannot become an Apply plan.

**Approvals:** Elevated preview implementation is in the authorized scope. No serving rollout or production data changes.

**State:** Ready for review
<!-- agent-workflow:end -->

Core `49e14f0` and Daymark `d4e1bdb` share the isolated preview coordinator. The installed paper fixture finds six exact additions, two unchanged yellow annotations and 16 exclusions, with exact before/after tags. The Daymark API test passed duplicate selection, normalized duplicates, tag cap, oversize failure and cross-account denial, with zero SQLite changes and outbound or provider calls. The mobile Tasks journey showed the exact change and invalidated the preview on completion, including a pending response. Core also checked a 100-of-10,000 sample, cancellation, expiry and revoked snapshot access. Independent review cleared stale UI, cross-target aliases, and malformed operation evidence. Both adapters explicitly decline hypothetical imports. The combined candidate still needs final hosted and live qualification.
