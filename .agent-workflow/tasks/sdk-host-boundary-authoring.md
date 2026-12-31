# Share scoped authoring and exact displayed-revision edits

Source: [Authoring SDK host boundary, Phase 2](../../docs/internal/authoring-sdk-host-boundary.md#2-put-the-authoring-method-in-the-sdk). This record covers its first runnable slice.

<!-- agent-workflow:start -->
**Outcome:** Both SDK entry paths use the same authoring method for a scoped request and one exact displayed-revision edit, including a diagnosed correction.

**Target:** Keir Core Authoring SDK and Daymark’s advanced authoring adapter. The implementation baseline is the matched Core, Daymark and installed SDK handoff after comparison adoption merges.

**Scope:** Capture parcel-only and configured displayed-revision replays; share the minimum instructions, candidate tool shape and edit protection those replays exercise. Keep existing Team and Personal authoring controls.

**Constraints:** Leave domain facts, privacy filtering, project lookup, native validation, authority, persistence, approval and dispatch with the host. Preserve historical readers and evidence, exact Live/Draft/Proposal and replacement identities, typed settings and resolved-value witnesses, and both SDK entry paths. No resolver migration, semantics rewrite, comparison edits, provider spending, package publication or rollout. No implementation edits before the matched handoff and independent plan review.

**Completion criteria:** Parcel-only preparation exposes only declared parcel fields, with no Daymark instructions, tool fields or private context. Both SDK paths offer the same supported exact edit after at most one diagnosed correction, preserving declared defaults, resolved settings and witness, prior example inputs and unrelated expectations. A wrong target, changed edit claim or sibling rewrite yields no replacement; earlier valid offers and the current saved revision remain intact. Team and Personal controls still pass.

**Requirement baseline:**
{"source":"docs/internal/authoring-sdk-host-boundary.md#2-put-the-authoring-method-in-the-sdk","outcome":"Both SDK entry paths use the same authoring method for a scoped request and one exact displayed-revision edit, including a diagnosed correction.","scope":"Capture parcel-only and configured displayed-revision replays; share the minimum instructions, candidate tool shape and edit protection those replays exercise. Keep existing Team and Personal authoring controls.","constraints":"Leave domain facts, privacy filtering, project lookup, native validation, authority, persistence, approval and dispatch with the host. Preserve historical readers and evidence, exact Live/Draft/Proposal and replacement identities, typed settings and resolved-value witnesses, and both SDK entry paths. No resolver migration, semantics rewrite, comparison edits, provider spending, package publication or rollout. No implementation edits before the matched handoff and independent plan review.","completion_criteria":"Parcel-only preparation exposes only declared parcel fields, with no Daymark instructions, tool fields or private context. Both SDK paths offer the same supported exact edit after at most one diagnosed correction, preserving declared defaults, resolved settings and witness, prior example inputs and unrelated expectations. A wrong target, changed edit claim or sibling rewrite yields no replacement; earlier valid offers and the current saved revision remain intact. Team and Personal controls still pass."}

**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:authoring-sdk-host-boundary"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Moderate

**Reason:** Gray paths in both repos. Shared provider inputs and edit checks can change what data the provider sees and which replacement the reviewer can consider. The slice preserves the existing authority, approval and dispatch contracts.

**Discovery:** Both paths already use `runAuthoringTurn` and `miniAppAuthoringHandler`. Core supplies an exact `editSource` and the shared loop already teaches the defaults/resolved distinction. Daymark adds `shownTool`, `shownChange`, frozen change checks and proposal checks, and appends app-specific instructions even for the parcel test. It also owns project lookup and native rechecks. Move only the generic parts used by both paths; keep Daymark’s retained-source domain handling at its current boundary.

**Material assumptions:** Matching offline artifacts and the comparison-adopted Daymark revision will be handed off together. If the relevant files or installed packet differ from the accepted controls, compare revisions and refresh only affected baselines before editing. If a shared check needs new host authority, a change to the retained packet/wire contract, or different behavior for saved edits, stop and return that design decision for review.

**Plan:**
1. Confirm the matched handoff. Extend the existing Daymark parcel fetch stub to capture instructions, tool definitions and parsed `currentContext`. The Daymark fixture stops at `SELECTION_OCCUPIED` before model resolution; use it for the provider-envelope leak check. Keep successful parcel preparation as a separate Core positive control through both paths. In `shared-loop.test.mjs`, replay one configured wording edit against the same displayed revision through both paths; reuse `configured-smoke.mjs` for the differing declared defaults and resolved settings.
2. Start at `authoring-sdk/keir-authoring-agent.mjs` and `mini-app-authoring.mjs`, the existing shared turn and preparation seams. Derive scoped instructions and tool shape from the admitted declarations and exact edit source. Use or share the existing edit validation for frozen kind, ID and requested change, declared defaults and retained example inputs. Keep the existing single diagnosed repair limit and slot checks. Preserve Daymark’s same-behavior exception only for the exact gapped Proposal with a checked gap, unchanged agreement and all prior cases unchanged in order, with new cases appended. Update `authoring-sdk/index.mjs` and Daymark `src/team-authoring-turns.mjs` to use that path, removing only the code it replaces. Keep the Daymark project references and plan validation local. Avoid a new catalog API or packet migration.
3. Stop after the two replays and compatibility controls pass on the combined offline candidate. Resolver consolidation, semantics and isolation wording, and wider relationship diagnostics remain separate Phase 2 work.

**Verification plan:**
- Scoped provider request → Daymark `tests/mini-app-preparation.test.mjs`, “Personal selection diagnostics use captured and current native catalog keys,” and both paths of Core `examples/authoring/shared-loop.test.mjs`. Check the exact allowed hooks and tool fields as well as the absence of Daymark prompts, project/fixed view fields and private payloads.
- Exact edit and correction → extend `examples/authoring/shared-loop.test.mjs`; reuse `authoring-sdk/configured-smoke.mjs`. Make the first attempt fail one diagnosed slot and check that only that slot changes. Assert exact target and replacement token, preserved defaults and actual resolved settings/`configDigest`, prior case IDs/initial/actions and sibling expectations. Try stale or different target and unrelated changes as negative controls. Assert no failed attempt replaces an earlier offer or writes the saved revision.
- Daymark compatibility → the `mini-app-preparation.test.mjs` Personal V1/V2 lifecycle and Team linked native/recovery tests; the exact Draft and gapped Proposal tests in `tests/mini-app-examples.test.mjs`; the shown Live/recovery test in `tests/studio-prepare-again.test.mjs`. Check that a same-behavior replacement outside the existing append-only Proposal exception is refused. Keep provider requests scripted and run against the matching installed SDK.
- Core compatibility → installed `fixed-model.test.mjs` Booking holdout and `shared-loop.test.mjs` renamed JVM-lot model/one-slot repair. Reuse evidence for unchanged controls; rerun on the new package where the shared path changed. Verify workflow and fresh Redline paths in both repos.

**Plan review:** Pending independent review of this exact plan.

**Approvals:** Not required at this risk level. The matched comparison-adoption handoff remains a separate prerequisite.

**State:** Blocked
<!-- agent-workflow:end -->

## Baseline and next action

Planning branch: `work/sdk-host-boundary-authoring`, based on Core `9b8fd25`. The accepted offline baseline on Core `4c30a03` and Daymark `e5d6f4b` passed the installed Booking holdout, both-path linked repair, Daymark parcel diagnostics, Personal V1/V2 lifecycle and Team native linked/recovery controls. The separately run configured edit smoke also passed, including empty resolved settings and missing or stale witnesses. The [Core safety contract run](https://github.com/rore/keir-core/actions/runs/52928870467) passed on `9125fbe`. Core comparison is integrated and independently checked; Daymark comparison adoption is pending.

Next: secure an independent review of the bounded extraction plan. Begin fixture and SDK edits only after both plan clearance and the exact comparison-adopted Core/Daymark/package handoff. No implementation has started.
