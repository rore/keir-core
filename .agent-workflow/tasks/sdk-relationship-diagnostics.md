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
