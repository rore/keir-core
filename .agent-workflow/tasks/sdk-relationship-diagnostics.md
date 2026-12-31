# Share relationship failure diagnosis

Part of [Phase 2](../../roadmap/features/authoring-sdk-host-boundary.md). Bases: Core `ae9a4ce`, Daymark `c709001`.

<!-- agent-workflow:start -->
**Outcome:** Both SDK authoring paths identify a failed relationship from the scoped declarations, and Daymark preserves its existing explanation for a linked task save that could not be checked.
**Target:** Core authoring SDK and Daymark scoped authoring.
**Scope:** Shared relationship failure details, Daymark's explanation adapter, offline replay, and the installed Daymark package pin.
**Constraints:** Keep host wording and business facts local. Preserve authorization, scope, the one-repair limit, evidence checks, no-save handling, existing proposals and revisions, and historical package assets. Do not change saved schemas, native execution, semantics compatibility, or provider budgets.
**Completion criteria:** The same invalid declared link is diagnosed on a renamed host and Daymark. A corrected link uses the existing one-repair path. Failed correction still saves nothing and Daymark's existing fallback message remains specific to the matching relationship case. The installed package and lockfile match provenance.
**Requirement baseline:**
{"source":"work-record-initial","outcome":"Both SDK authoring paths identify a failed relationship from the scoped declarations, and Daymark preserves its existing explanation for a linked task save that could not be checked.","scope":"Shared relationship failure details, Daymark's explanation adapter, offline replay, and the installed Daymark package pin.","constraints":"Keep host wording and business facts local. Preserve authorization, scope, the one-repair limit, evidence checks, no-save handling, existing proposals and revisions, and historical package assets. Do not change saved schemas, native execution, semantics compatibility, or provider budgets.","completion_criteria":"The same invalid declared link is diagnosed on a renamed host and Daymark. A corrected link uses the existing one-repair path. Failed correction still saves nothing and Daymark's existing fallback message remains specific to the matching relationship case. The installed package and lockfile match provenance."}
**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:authoring-sdk-host-boundary"}],"pull_requests":[]}
**Risk:** Elevated
**Complexity:** Moderate
**Reason:** Redline reports gray paths in both repos. The change crosses the SDK/host boundary and must preserve the meaning of failure and repair without changing authority.
**Discovery:** `miniAppAuthoringHandler()` already checks links and bounds repair. Daymark re-parses a tool path and candidate, looks up scoped declarations, and recognizes one two-link pattern for its settled failure message. This uses no new native evidence and does not authorize any proposal.
**Material assumptions:** The shared checker can expose the scoped link facts at the existing failure point without changing the provider reply, durable rejection format, or native observations. If that requires new authorization or durable state, stop and return to plan review.
**Plan:** Resolve the failed link and its declared sibling links from the validated candidate and scoped semantics in the shared handler, reusing the path already used for repair. Expose only the minimal correlation facts to the immediate host caller. Daymark chooses its existing business wording from those facts. Keep undisclosed and unknown relationships absent. Do not change historical packet bytes or broaden the aggregate runtime evidence failure.
**Verification plan:**
- Name-independent diagnosis → red/green installed renamed-parcel replay; exact failed relationship index/hook pairs, unrelated and unknown declarations, and one allowed repair versus an invalid retry.
- Daymark retains its behavior → existing linked Team correction/save case and a focused no-save failure case for the existing message; verify no extra dispatch, writes, or replacement.
- Install and compatibility → archive/lock integrity and retained historical assets, plus affected package and compiler checks.
**Plan review:** Agent technical review: independent architecture GO on `4ca15ed`. Use the parsed candidate at an indexed dependency failure; keep the transient result separate from provider diagnostics and checkpoint facts. Preserve first-attempt repair choices and correlate on either attempt.
**Approvals:** Not required at this risk level.
**State:** Ready for review
<!-- agent-workflow:end -->

## Plan review

The immediate host sees only the failed position and the scoped relationship references claimed by this proposal. Unknown indices and aggregate runtime witness failures have no attribution. Daymark retains its host-specific explanation and per-Send match for a subsequently refused correction. Verify matching and near-miss failures and reuse the existing successful correction case.

## Baseline evidence

On the installed resolver candidate (`sha256:0d3d7fb49bd10d7452765c4ee85b6c039a000bb8f9e46b4ac5b056ad82fcc1d2`), the renamed `example.parcels` host rejected the wrong read occurrence as `LINK_UNAVAILABLE` at `/agreement/dependencies/0/links/0`. One corrected reply produced the proposal (two provider calls total). The immediate host adapter received the path and repair hint but no scoped relationship facts. This isolates the missing output without changing the existing correction contract.

## Core implementation

The handler attaches non-enumerable `linkClaims` only for a specific failed declared relationship. It describes the failed and sibling claims by scoped relationship reference and hook pair. The renamed-host regression fails on the old package because those claims are missing. The candidate passed the existing paired correction test and the new host-only attribution test, including a failed retry, an unknown index, and missing runtime evidence. The transient facts are separate from persisted rejection and provider diagnostics.

The installed archive from Core `1395303` has SHA-256 `8302ef9b937f6ad68b1d32f1996317176227372bcbaf0df4ff9d4675a4775fe5`. All 88 files match staging and all 62 bundled assets match the prior archive byte-for-byte. Four text files differ from the named Git source only in line endings. The exact installed attribution case passed in 9.5 seconds and the paired correction case passed in 30.1 seconds. The same archive also passed all nine installed Booking/model-resolution controls and the configured wording and saved-settings smoke through both SDK paths.

Compared with Daymark's current `0.1.3-bounded-wording.1` archive, the only substantive changes are `fixed-host.mjs`, `mini-app-authoring.mjs`, the README and the package version. The file inventory and all bundled assets are identical.

Independent result review held `1395303`: the bounded-wording early refusal bypassed the attachment. The added handler regression reproduced the missing facts on that exact installed archive. Attach the transient claims inside the common refusal constructor so this path also reports them without allowing repair or fallback.

The corrected `0.1.3-relationship-diagnostics.1` archive from Core `361b4fe` (SHA-256 `c52f4f7dd5aa169c4d43e23f2ec4285401bcec8080fe892cfb5c7652f8cb7ebc`) passed the installed attribution test in 11.6 seconds. The wording refusal retained the exact claims with one provider call, zero example observations, no offer, and repair and fallback disabled. No claims leaked into provider diagnostics or the journal. All 88 installed files and lock integrity matched; only the handler and version differ from the prior archive, with all 62 bundled assets unchanged.

## Daymark behavior evidence

The installed `8302ef9b` archive passed the extended linked Team control in 89.6 seconds: the original correction and saved check passed, the matching failed retry used Daymark's linked-save explanation, and the sibling-absent retry used the generic explanation. Each failed Send used two provider calls and preserved the exact proposal, saved revisions and evidence, and native tasks. Distribution and focused compiler-provenance checks also passed. Reuse the unscoped behavior evidence for the corrected repin: moving the diagnostic into the shared refusal constructor changes the early wording-refusal path, and the corrected installed test covers that path.

Daymark `49c23d830c16185d958d6fb298713aa6502d5648` (tree `02463b9a5f115dc2c4fe3641ae3d1a49a438b552`) pins the corrected archive from Core `361b4fe`. A fresh offline install passed nine distribution and two compiler-provenance checks. Independent readback verified the archive SHA-256 and lock SHA-512, all 88 installed files, 62 unchanged bundled assets, and unchanged historical vendor archives.

## Result review

Agent technical review: Independent architecture GO on the corrected Core handler and the exact Daymark pin. The Team explanation keeps the same failed endpoints, hooks, and distinct completion sibling within one Send. The final rejection code gate, confirmation, and offer and evidence protections remain in place.

Reviewed revision: Core `361b4feb9930fce17d007a8db91a9e9773d5a3d6` (tree `d4b72cb47f7682e62a80f14f303e9a9ec3717a3f`) with Daymark `49c23d830c16185d958d6fb298713aa6502d5648` (tree `02463b9a5f115dc2c4fe3641ae3d1a49a438b552`).

Verification adequacy: The reviewer repeated the failure using actual `edit.wording`, `displayedCandidateEdit` and `runAuthoringTurn`. The host received the exact claim with one provider request and no observation, proposal, repair, or fallback. Serialized errors, checkpoints, and the turn result contained no claims. The reviewer accepted the 89.6-second Daymark behavior run because the correction only changes the early wording refusal, and reviewed the exact final installation and asset evidence. The sibling-absent failure on the same discussion proved that the specific explanation does not carry across Sends.
