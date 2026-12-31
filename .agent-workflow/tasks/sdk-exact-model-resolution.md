# Resolve published model versions by digest and hook

Part of [Phase 2](../../roadmap/features/authoring-sdk-host-boundary.md), based on Core `47fc768`.

<!-- agent-workflow:start -->
**Outcome:** A host can publish supported versions of the same model and author against the exact requested version through either SDK entry point.
**Target:** Core authoring SDK.
**Scope:** Fixed-host catalog construction and shared exact resolution, installed regression coverage and SDK guidance.
**Constraints:** Keep one selected program per hook, reject stale or ambiguous model choices, preserve historical pins and Daymark behavior, and keep native runtime execution independent of the authoring packet.
**Completion criteria:** Installed coverage resolves both versions by digest and hook, rejects duplicate or withdrawn identities and mismatched hooks without fallback, and retains existing single-version behavior.
**Requirement baseline:**
{"source":"work-record-initial","outcome":"A host can publish supported versions of the same model and author against the exact requested version through either SDK entry point.","scope":"Fixed-host catalog construction and shared exact resolution, installed regression coverage and SDK guidance.","constraints":"Keep one selected program per hook, reject stale or ambiguous model choices, preserve historical pins and Daymark behavior, and keep native runtime execution independent of the authoring packet.","completion_criteria":"Installed coverage resolves both versions by digest and hook, rejects duplicate or withdrawn identities and mismatched hooks without fallback, and retains existing single-version behavior."}
**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:authoring-sdk-host-boundary"}],"pull_requests":[]}
**Risk:** Elevated
**Complexity:** Simple
**Reason:** Redline reports gray paths. Model identity controls which published contract is used in an authoring turn.
**Discovery:** The installed component path resolved the two PersonalReview versions separately. The fixed path accepted either alone and rejected both at `/host/models/1` because its definition map allows only one version per hook. `createAuthoring()` already delegates definition checking to `resolvePublishedDefinition()`. The component helper currently takes the first matching catalog entry.
**Material assumptions:** Versions of one family can share a hook while keeping one authoring choice per exact digest. If their coexistence requires changing host semantics, selection eligibility, or stored snapshots, stop and review that dependency separately.
**Plan:** Index fixed definitions by exact identity while keeping hook validation and catalog limits. Reuse shared resolution; refuse ambiguous catalog entries before reading definition bytes. Keep the runtime and Daymark pins unchanged.
**Verification plan:**
- Both exact versions resolve → installed two-version regression through both SDK paths.
- Wrong, withdrawn or ambiguous identities are refused → installed negative cases, including two programs targeting one hook.
- Single-version behavior and pins remain valid → installed fixed and dynamic Booking controls and packet-free native admission smoke.
**Plan review:** Pending independent architecture review.
**Approvals:** Not required at this risk level.
**State:** Blocked
<!-- agent-workflow:end -->

Implementation awaits independent review of the exact catalog and compatibility contract.

## Baseline evidence

On installed `0.1.3-bounded-wording.1`, two catalog entries with the same Booking model digest and hook but different declared result types returned no definition in one order and the definition in the reverse order. Both orders called the adapter. The regression should refuse both before reading any definition bytes.
