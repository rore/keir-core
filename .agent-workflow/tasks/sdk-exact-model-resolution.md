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
**Plan review:** Agent technical review: architecture GO on `c1de635`. Permit shared hooks only across distinct versions of the same domain. Reject ambiguous catalog matches before resolution. Keep exact selection and whole-catalog invalidation.
**Approvals:** Not required at this risk level.
**State:** Ready for review
<!-- agent-workflow:end -->

## Plan review

Architecture approved retaining rejection of cross-domain hook collisions and duplicate domain versions. Reordering the same fixed models preserves identity. Adding or withdrawing a version changes the catalog snapshot and blocks stale selection and offers without modifying history. Native compile, admit and invoke remain separate from Studio selection and do not require an authoring packet.

## Baseline evidence

On installed `0.1.3-bounded-wording.1`, two catalog entries with the same Booking model digest and hook but different declared result types returned no definition in one order and the definition in the reverse order. Both orders called the adapter. The regression should refuse both before reading any definition bytes.

## Implementation and evidence

The fixed host looks up definitions by canonical digest and hook and keeps a separate hook-to-domain check. The component resolver requires exactly one authorized match before invoking the definition adapter. Canonical catalog sorting, snapshot identity, and trust checks remain in place.

An offline install of the SDK candidate (`sha256:0d3d7fb49bd10d7452765c4ee85b6c039a000bb8f9e46b4ac5b056ad82fcc1d2`) passed all nine `fixed-model.test.mjs` cases in 17.7 seconds. The two-version test prepares each version through both the fixed API and the component turn, compares exact compiled bytes and checks the native result. It refuses withdrawn and wrong-hook choices and ambiguous pairs before adapter reads, rejects wrong bytes and pins, and refuses two versions of one hook in a single offer before observing examples. Reversing fixed model order preserves the selected revision. Extending the catalog hides the old pending offer, blocks the old selection, and leaves saved state intact. The existing Booking threshold holdout and cross-family and duplicate-domain-version checks passed.

The installed stock smoke compiled, admitted, and ran a native artifact before loading the authoring packet. It asserted `NO_OP`, zero ordered units, and no effects. The SDK candidate retains all 62 bundled assets byte-for-byte.

## Result review

Agent technical review: Independent architecture GO on the exact resolver slice. The reviewer traced both paths through preparation, compilation, admission and selection. Family restrictions, one program per hook, authority checks, catalog invalidation and saved history are preserved. No semantics or relationship diagnostics change is needed for this slice.

Reviewed revision: Core `2ba3cd0cc3f985d84e41fe66b1e24d6873afe8b7` (tree `5b46179fa1df29d0ed774d5a9ba14f23194b13a2`).

Verification adequacy: The reviewer accepted the installed 9/9 Booking checks, exact artifact and native results, rejection controls, packet-free stock invocation, and verification of the 62 retained assets. `git diff --check` passed. This approval covers the Core SDK; Daymark's archive pin and native runtime contracts are unchanged.
