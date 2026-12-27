# Stabilize the Authoring SDK across Booking, Daymark and Seerr

<!-- agent-workflow:start -->
**Outcome:** Preserve the live rule and its approval while editing, make execution and review agree, and let people finish an eligible unsaved proposal.

**Target:** Core Authoring SDK and Booking example; Daymark Personal and Team; local Seerr.

**Scope:** The five regressions, shared authoring and review behavior, historical offer recovery in Daymark, consumer qualification, and the delivery checks in the approved plan.

**Constraints:** Keep Core 0.5.2 and the preparation packet immutable. No provider calls for recovery. Run it on a disposable copy. Keep Seerr local. Commit, push, publication, restart and live spend require their own authorization.

**Completion criteria:** One exact SDK candidate passes package, headless, Booking, Daymark and local Seerr checks. The saved Equipment loans discussion demonstrates fresh preparation and separate confirm, approve and activation, with mobile and desktop evidence, no provider use, and no changes to the running demo.

**Requirement baseline:**
{"source":"docs/internal/authoring-sdk-stabilization.md","outcome":"Preserve the live rule and its approval while editing, make execution and review agree, and let people finish an eligible unsaved proposal.","scope":"The five regressions, shared authoring and review behavior, historical offer recovery in Daymark, consumer qualification, and the delivery checks in the approved plan.","constraints":"Keep Core 0.5.2 and the preparation packet immutable. No provider calls for recovery. Run it on a disposable copy. Keep Seerr local. Commit, push, publication, restart and live spend require their own authorization.","completion_criteria":"One exact SDK candidate passes package, headless, Booking, Daymark and local Seerr checks. The saved Equipment loans discussion demonstrates fresh preparation and separate confirm, approve and activation, with mobile and desktop evidence, no provider use, and no changes to the running demo."}

**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:authoring-sdk-pilot"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Large

**Reason:** Shared authoring and host paths are gray under Redline. Compatibility, active approval, confirmation authority and report integrity need independent review across three repositories.

**Discovery:** SDK `createAuthoring` deletes the proposal at admission and checks execution in `selected()` separately from readback. Its smoke test expects explanation to discard the offer. Daymark already finds historical unsaved offers and checks confirmation receipts. The [host semantics contract](../../docs/specs/host-semantics.md#when-the-meaning-changes) separates the exact reviewed digest from the guarantee version.

**Material assumptions:** The existing preparation path can verify retained source without provider access. If retained source, identity or receipt data is insufficient, stop recovery and preserve read-only history. A legacy combined fingerprint proves exact match only; do not infer which part changed. If qualifying the same archive requires changing a compiler, runtime, or packet pin, stop and review that scope change.

**Plan:** Protect immutable live approval and unify selection evaluation before changing conversation state. Reuse the verified semantics comparison. Share only the offer/context and review behavior that both paths use. Bind Daymark recovery to the existing discussion, confirmed receipt and preparation paths. Adopt one installed candidate in all consumers, then obtain independent review of the combined result.

- Retention and new decisions are separate. Keep exact review inputs for new SDK and recovered offers; retain an offer across conversation-only changes only while its work baseline and authority match. Preserve withdrawal on verification invalidation. Preserve established Daymark Personal compatibility for existing decisions, including turning a stopped rule back on.
- Keep legacy 0.1.1 approvals unchanged and runnable on an exact recomputed fingerprint match only. A mismatch requires fresh review and approval. Use split execution identity and validated semantic compatibility only for new approvals that bind it. Do not create legacy proof or silently re-sign records.
- Recover only in an explicitly resumed or current discussion. At entry and commit, check the server-side current-discussion lease, exact authorized message and digest, conversation version, latest pending offer, and draft and selection baselines including affected Personal hooks. Read the durable confirmation ledger and exact receipts both times: open the saved revision, allow known unsaved to proceed, and block unresolved outcomes. Normalize retained source for the existing preparation path. Atomically publish one fresh offer; never rebase over changed work, write a draft, or reuse old authority or evidence.

**Verification plan:**
- Live selection and approval stay unchanged during draft work → SQLite and async cloning store regressions, including 0.1.1 upgrade, reopen, compatibility and native execution.
- Stale and interrupted work cannot gain authority → SDK and Daymark service checks for stale versions, cancelled writes, revoked access, and receipt replay.
- A visible earlier offer can be recovered without AI → Equipment loans on a disposable copy at both viewport widths, with separate decisions, one new revision, and the live preview untouched.
- One exact SDK works for all three consumers → packaged Booking and headless checks, Daymark Personal and Team browser checks, and Seerr's cutoff, fail-closed selection and native request checks.
- Compatibility affects execution, status and new decisions independently → unchanged legacy snapshot, legacy mismatch, rollback after a candidate write, and compatible live A alongside stale offer or draft B.
- Recovery is atomic at a changed baseline → pause preparation; separately admit confirmation, publish a newer offer, or change the draft, affected hook selection, or lease; assert no stale replacement and no extra draft. On both SDK stores distinguish completed replay from interrupted admission, dispatch and saved-unchecked checkpoints.

**Plan review:** Agent technical review: § Plan review. Focused re-review approved the four corrections.

**Approvals:** Product work approved in the coordinating conversation. The owner separately approved committing and pushing Core and Daymark, publishing the verified SDK archive after hosted checks, committing Seerr locally, and updating Daymark with a verified backup and rehearsal. The owner approved one independent live Personal and Team walkthrough on synthetic data, then directed that it proceed without the earlier budget gate. Equipment loans stays on version 1.

**State:** Ready for review
<!-- agent-workflow:end -->

## Implementation

Pinned Core `6dc2e7a`, Daymark `a343471` and local Seerr `b9aa4a3`. Verified the plan copy against SHA-256 `7f9929290da170bdf905b311d1922bf4b41bc6bbeb437fd56d6c09192cc75e2d`.

The `0.1.2` candidate has immutable live approval, split execution identity, retained scoped offers, phase-aware replay and a shared version switch. The isolated installed-package type and headless lifecycle checks passed against SQLite and an asynchronous cloning store. The published 0.1.1 package produced an old approval that stays runnable on exact match; old rows stayed identical after rechecking with the candidate, and the old package could still execute that selection. Booking passed offline: the live rule still refused the library and allowed the hall after the draft recheck. The compiler, runtime dependency, packet and embedded notices match the prior release.

Earlier candidates passed all 13 local Seerr service and Chromium checks and the copied Daymark recovery at 1440px and 390px. The latter preserved original messages, rejected the old confirmation, saved one revision per copy and made zero provider calls. Only activation changed the live version. A loan was blocked pending the required follow-up and a non-loan was unchanged.

Combined review found four blockers: broken-catalog readback, stale current-discussion binding, cancellation after session revocation, and export of human-facing live wording. It also found stale receipt phase and nonpersistent offer withdrawal. The follow-up uses guarded catalog reads and current replay phase, binds explicit discussion changes, settles revoked turns and remembers verification withdrawal against the exact offer. Provider wording is rebuilt from verified live source against the current catalog without display-name substitutions.

Candidate `a023ed1bcc9e3c77b39dad2063289f92aa2a998d8e3684465534414153e97fe0` includes the original compiler, packet, notices and license. Its installed-package types, SQLite and cloning-store smoke checks, authentic rollback and Booking passed. Daymark's build, eight provenance checks and 22 focused service checks passed, including sign-out and persistent withdrawal.

Follow-up review identified missing native activation proof in Team Live readback and a missing retry after stale or failed discussion binding. Team now verifies the pinned activation, approval and evidence before showing Live or exporting rules. Its alternate host shares the existing current-evidence requirement with Studio. The recovery pane clears a stale local binding and offers a retry. The copied Equipment loans acceptance passed again on the exact archive at 1440px and 390px. An earlier attempt, run alongside several other compiler and browser suites, failed verification with HTTP 422; the isolated run succeeded without changing the limits.

Local Seerr passed server and web type checks, 12 service checks and the browser lifecycle on the exact archive. The browser passed when run separately after a parallel run timed out. Rechecking kept cutoff 6 live until activation of cutoff 7; invalid selection stopped request creation before writes or dispatch. Core, Daymark and Seerr working diffs passed the Work Record and whitespace checks.

Booking also passed the shared Studio check at 1440px and 390px: both two-guest examples show eight seats but give opposite outcomes according to whether the room allows guests. Keyboard selection, visible focus and reload worked at both widths. Daymark's eight focused Chromium checks passed, including recovered-offer binding retry, Team replacement, current discussion changes at both widths, exact receipt readback, the Personal and Team version switch, and the alternate JVM host's native and Studio rejection of mismatched evidence. The missing-activation service check confirmed unavailable Studio status and blocked provider context.

On both Equipment loans copies, the final native check verified that the new rule assigned the linked inspection to Sam, rejected completion of the loan first, then let it complete after inspection and created Clean and reshelve. The inventory task completed normally. The original backup hash and history were unchanged, one revision was saved per copy, and no provider dispatch occurred.

## Result review

Agent technical review: Independent combined review and follow-up reviews of the Core and Daymark corrections.

Reviewed revision: Core `6dc2e7a`, Daymark `a343471` and Seerr `b9aa4a3` with the working snapshots below and the archive identified above.

Verification adequacy: The blocking implementation findings were resolved, independently rechecked and exercised by the final focused checks. Retained evidence covers the exact installed archive, original store compatibility, safe draft decisions and the copied native user journey. Hosted CI, publication, a backed rollout and independent live acceptance remain separate delivery gates.

Uncommitted snapshot identities (SHA-256 of the sorted changed-file path and content-hash list, excluding this Work Record and Seerr's local configuration): Core `9d1708929bca78f5214a022a20110098dbaec9d15773afe6e4f42d32ccc4cdc2`; Daymark `10dce1b77380d48e6dabc7c428f1db63c268c3556ae56443e2db98d098715e04`; Seerr `1964624b14e9f13663cc8608970cdbc022b165f57b27eff92a24d3bac5e5bdc4`.

The reviewer noted a remaining nonblocking race for asynchronous stores: if two operations advance state between a replay's receipt and state reads, the receipt may report an earlier phase. Replay still performs no work. The fix covers a final append for the same operation, including the usual interrupted Confirm readback.

## Delivery

Core `b5941c2` passed [Keir contract](https://github.com/rore/keir-core/actions/runs/52128156943), [release packaging](https://github.com/rore/keir-core/actions/runs/52128156980) and [Agent Workflow](https://github.com/rore/keir-core/actions/runs/52128157120). Seerr `f90023f` was saved locally on `keir-authoring-sdk-0.1.2`.

Daymark's [first hosted run](https://github.com/rore/keir-demo-app/actions/runs/52128160313) found six wrapper assertions still expecting a read without a replay receipt. `de5454a` checks the explicit `COMPLETE` or `INTERRUPTED` status and keeps the existing no-repeat assertions. All 15 focused SDK and distribution checks passed on the staged revision. [Full hosted CI](https://github.com/rore/keir-demo-app/actions/runs/52129033239) was started for this test-only follow-up. The SDK and production assets are unchanged. The exact SDK archive was downloaded and verified from the draft GitHub release, and the previous Daymark build and candidate both opened the same disposable backup.

The second hosted run passed Node and 399 Chromium checks. Two saved-text browser assertions still counted only Send requests. `6397d78` asserts the exact authorized discussion bindings alongside the two Sends and retains the zero native writes assertion. Both focused Chromium checks and the [full hosted rerun](https://github.com/rore/keir-demo-app/actions/runs/52131719871) passed, including 947 Node and 401 Chromium checks. The production assets and SDK archive stay unchanged. The [published SDK 0.1.2](https://github.com/rore/keir-core/releases/tag/authoring-sdk-v0.1.2) archive and checksum were verified against the draft and the locally qualified bytes. Core 0.5.2 remains the latest Core release.

The backed Daymark update serves the exact tested assets from `6397d78`. All 38 database tables, schema and Assistant settings matched the fresh backup. All three accounts retained access to saved work. At cutover, Equipment loans still selected version 1 and its saved discussion was unchanged.

The published tag resolves to Core `b5941c2`. The documented Windows Booking install passed from fresh public downloads, including both checksum checks, the offline refusal for the library and a successful hall booking. Daymark's bundled SDK is byte-identical to the published download. Daymark `22e0620` records the verified release and source revision; all eight distribution checks passed locally. This metadata and test update leaves the running build unchanged. [Hosted CI for the provenance update](https://github.com/rore/keir-demo-app/actions/runs/52135301284) is pending.

The independent live reviewer exercised Personal and Team through ordinary Studio and Tasks at 1440px and 390px. In Personal, version 1 refused an undated print proof, and version 2 limited the refusal to high-priority proofs. In Team, version 1 created one glaze inspection after matching completions, and version 2 excluded test tiles. The expected changed and near-miss outcomes passed. The reviewer disabled both test rules. Four Sends used five successful provider calls. A read-only comparison found all original active selections identical and no extra active selection. Equipment loans' original revision and messages were intact; an unapproved checked version 2 and two messages were added after cutover outside the synthetic test scenarios. They were left in place.

The core lifecycles passed. The same walkthrough found a follow-up UI gap in both scopes: confirming a replacement hides the Live / Draft switch despite the old version still running. See [Daymark saved-version switch](daymark-saved-version-switch.md). The provider, native rule execution and published SDK are verified independently of that presentation gap.

## Plan review

The independent reviewer inspected the exact approved plan and the pinned Core and Daymark sources. Four findings blocked implementation: distinguish running a compatible selection from granting new authority; use exact-match-only legacy approval; fence historical recovery at both entry and commit; and test commit races and interrupted receipts directly. The reviewer rechecked the clarifications above and returned GO with no remaining plan blockers.
