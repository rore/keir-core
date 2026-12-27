# Make the Authoring SDK safe to reuse

**Proposed design and delivery plan.** Start with Authoring SDK 0.1.1 and Core 0.5.2. The [pilot](../../roadmap/features/authoring-sdk-pilot.md) proved that two hosts can use the package. This round must prove that both get the same answers to three questions: **What runs now? What am I editing? What did the examples prove?**

Use one Core change with one consumer qualification round. Keep the existing high-level `createAuthoring` API and the component path Daymark uses. Keep React optional. No new service, storage framework, compiler or runtime change is needed.

## 1. Protect the rule in use

Start in `authoring-sdk/index.mjs` and the installed-package `smoke.mjs`. Turn the five reported failures into permanent regressions as each fix lands. Use the [booking example](../../examples/authoring/) with scripted replies, the real compiler and the matching runtime.

- **Separate the draft and the selected revision.** Replace the draft when checking or approving it. Capture an independent snapshot on activation. Avoid mutating nested objects shared with older checkpoints. This must also work when a store already contains a draft and selection pointing to the same object.
- **Prove it with two stores.** Run the same lifecycle against SQLite and an asynchronous store using `structuredClone`. Activate A, recheck the draft, then edit, fail a check and approve B. Only the draft loses approval on recheck. Until B is explicitly activated, A must retain its exact approved source, evidence, manifest, artifacts and native decision. Repeat after reopening the store. Reject a concurrent stale write and replay a completed operation without a second effect.
- **Preserve recovery.** A cancelled check or failed append must leave the last durable state intact. A confirmed draft saved before an interruption remains saved and unchecked. Never recreate missing approval from a matching revision ID.

## 2. Make selection and status agree

Use one selection evaluation for `selected()`, `read()`, command responses (including replay), Studio and assistant context. Evaluate the same authorized snapshot for each response. Revalidate at execution and before committing decisions. A displayed status never grants authority.

| Stored state | `selected()` | Studio and assistant |
| --- | --- | --- |
| No choice yet | Throws | Not set up |
| Explicitly disabled | `null` | Off |
| Verified, compatible selection | Exact approved bindings | Live, with revision |
| Missing, corrupt or incompatible selection | Throws | Blocked, with a safe reason and recovery action |

Keep the public execution contract. Never translate an error into Off. Preserve explicit authorized disable and the ability to review and replace a blocked rule. Do not show stale material as a runnable rule or expose unverified source to the provider.

**Use the [existing semantics contract](../specs/host-semantics.md#when-the-meaning-changes).** The current fingerprint includes all descriptive text. Keep that exact fingerprint for in-flight work and new confirmation, approval and activation. For continued execution, separately bind the host, catalog and isolation to the approved revision. Keep the existing source, artifact, model, evidence and approval checks. Preserve the exact reviewed text digest and semantics version. Bind the new execution identity into approval integrity checks.

Reuse `compareSemantics` from the verified semantics module. `preparation-packet.mjs` currently loads that module without exposing the function. Keep the pinned packet unchanged. A validated same version or explicitly compatible successor can keep running if every other check passes. Unknown, incompatible or malformed declarations block execution. The host must change the version when guarantees change. Never infer compatibility by comparing strings or stripping punctuation.

**Upgrade test:** Load real 0.1.1 snapshots. Keep exact matches working unchanged. An old combined hash alone cannot prove which input changed. Before changing host wording, verify the original inputs and retain the proof needed for compatibility, or require fresh review and approval. Never silently re-sign old records. Test an unchanged upgrade, wording-only edit, compatible version, unknown/incompatible version, changed catalog or isolation, and altered evidence. For each, assert both the execution result and visible status. Document the upgrade and rollback path before publishing.

## 3. Share conversation behavior

Use the existing SDK turn and preparation modules. Extract only decisions used by both `createAuthoring` and Daymark's `src/team-authoring-turns.mjs`. Keep the host's authorization and transaction checks around those decisions.

- Send compact, scoped facts for the live selection, saved draft, check and approval state, and unsaved proposal. Identify which revision is being edited. When live and draft differ, supply the authorized live behavior needed to explain the difference, within existing context limits. Mark omitted detail explicitly. Keep status when optional detail is dropped. Test identical history and version with different selections, including Off and Blocked.
- Stop deleting a valid proposal at `ADMIT`. A successful explanation, clarification or typed “ok” leaves it unsaved and available after reload. A newly verified offer replaces it. Explicit confirmation consumes it once. A failed or interrupted turn must neither erase the last valid offer nor publish an incomplete replacement. Recover from the last durable checkpoint without replaying dispatch.
- Recheck the proposal's scope, authority, draft and selection baseline, catalog and exact review inputs at confirmation. A conversation-only version increment must not invalidate it. Changed authority or underlying work must prevent confirmation. Preserve Daymark's session, per-hook selection and history restrictions. An older discussion may display a proposal but cannot make it confirmable again.
- Replace the smoke test that expects “Explain the offer” to discard the offer. Retain the neighboring stale-catalog rejection. Cover reload, replacement, concurrent edits, revoked access, cancellation, dispatch denial, oversized context and duplicate confirmation. Verify that text alone cannot save, check, approve or activate anything. Display persisted status even if assistant prose contradicts it.

### Recover an unsaved proposal from the current discussion

The [Daymark version switch](../../.agent-workflow/tasks/daymark-proposal-switch.md) made earlier proposals readable. A person who can still see the proposed change needs a way to finish it. Treat this as a release requirement alongside retaining new proposals.

1. Show **Prepare again** beside **Not saved** when the current discussion has an eligible historical proposal. Explain: “This earlier proposal was never saved. Prepare it again to review and check it. Your live rule won’t change.” A valid pending proposal goes straight to **Confirm and check**. Archived discussions stay read-only and point to **Resume this discussion** where allowed.
2. Daymark resolves the exact message from its own records for the authorized person, project and discussion. Verify the proposal identity, current version and absence of a newer pending proposal. Check confirmation receipts first. Open an already saved draft if available. Resolve an uncertain submission before allowing another attempt.
3. Reuse the SDK's existing preparation path with the retained agreement, programs and examples. Recompile, validate permissions and capabilities, rerun isolated verification and rebuild the comparison against current saved and live work. Use fresh authority and a new proposal identity. Never reuse old approval, compiled output or check results. No provider call, automatic resend or typing the request again.
4. Show the fresh proposal and any differences. **Confirm and check → Approve this draft → Turn on** remain separate decisions. After each step, open the appropriate pane with the next available action or the reason it is blocked. Preparation alone cannot save a draft. If the source is incomplete, the baseline conflicts or validation fails, explain what changed and offer a way to revise the request. Never silently overwrite newer work or resend a follow-up like “ok”.

Keep this recovery action host-specific where it depends on discussion history. The SDK supplies preparation and the shared review controls. Hosts without retained source need no new history store.

## 4. Make Studio explain the decision

In `authoring-sdk/studio/`, share the version switch and the rules for choosing what to display. Daymark can keep its layout, domain names and richer history. Update the public TypeScript types and check both default and custom consumers.

- Open a new **Proposal** first. Offer **Live** only for verified execution. Show **Draft** when its content, evidence or approval differs, even if it shares the live revision ID. Avoid duplicate views while keeping valid draft actions reachable. Label the actual comparison baseline. Switching changes only the view. Keep keyboard focus visible. No write, provider request or permission change.
- Show **Starting conditions → Action and inputs → Expected → Observed** in order. Include meaningful false, zero, empty and simulated-failure values. Show what was actually checked. Distinguish unchecked, failed and inconclusive results. Keep raw JSON optional. Never attach another revision's results to a proposal.
- For the booking example, two guests and eight seats must visibly produce different outcomes because `allowsGuests` is false in one room and true in the other. Check this without expanding details. Verify desktop and narrow layouts, keyboard navigation, action targets and reload.

## 5. Prove reuse before release

Build one candidate tarball. Test the installed bytes, including a headless install without React. Run the existing SDK boundary, type and package checks. Update the SDK guide, booking example, relevant assistant instructions and host integration guidance with the behavior they exercise.

| Consumer | Required evidence |
| --- | --- |
| Booking | Complete offline lifecycle and all five regressions. Show the selected rule still deciding a booking after a draft recheck. |
| Daymark Personal and Team | Use the shared proposal decision, context and version switch. Remove the replaced local branches. Verify a new proposal, clarification, reload, comparison and explicit confirmation. Exercise recovery on an isolated copy as described below. Preserve prior receipts, tag warnings, access boundaries, spending caps, holds and native behavior. |
| Local Seerr | Use the same package through `createAuthoring` and default Studio. Reopen a prior selection, recheck the draft and verify the request cutoff stays at 6 until activating 7. Confirm blocked selection stops creation before save or dispatch. Preserve transaction isolation, permissions and request validation. |

The SDK owns reusable decisions and presentation. Hosts own authentication, data scope, storage, confirmation authority, billing, native execution and application layout. Keep Daymark's private discussions and Seerr's request transaction in their hosts. Test common outcomes on both paths. Do not build a second conversation engine or move Daymark's database model into Core.

**Equipment loans regression:** Keep the running demo read-only. On a disposable copy, start at Live version 1 with the historical “Camera return inspection” proposal and no confirmation receipt. Recover it from the proposal pane at desktop and mobile widths. Verify the title, completion message, assignee, follow-up and both loan and non-loan examples. Reload and finish the three decisions. Only **Turn on** may replace version 1. Exercise a real task on the copy. Assert zero provider requests, one saved revision, intact original history and rejection of direct confirmation of the old offer. Cover a double click, a newer draft, changed access and an unresolved receipt.

## Review and delivery

The manager coordinates one implementation record in Core and the consumer checks. Use lower-cost contributors for bounded tests and host adaptations. Get independent technical review of the plan and combined result, including old approvals, stale offers and failure paths. Obtain human approval for changes to established behavior. Reuse exact passing evidence. Stop if selection can silently change, a stale offer gains authority or a consumer needs an unreviewed workaround.

Follow the [SDK release and Daymark rollout procedure](../releasing.md#release-only-the-authoring-sdk). Verify the same archive before and after publication, preserve earlier releases and update the compatibility table. Run required consumer CI on the adopting revisions. Keep Seerr local. A Daymark update needs a verified backup, rehearsed rollback, served-build and saved-state checks, then independent live acceptance. Publication, restart and paid provider use require their own applicable authorization. Offline qualification alone cannot establish live assistant behavior.
