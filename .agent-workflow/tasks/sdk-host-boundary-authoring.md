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

**Plan review:** Agent technical review: Architecture GO on Core `46badd8f1fcda116dbec50cc36761280c0a2c1f9`, including the delta from `4ca8441`. Use an actual wording change in the Booking replacement and test changed defaults as a separate configured rejection. Architecture subsequently cleared the bounded wording contract below on the held `4a5d285` / `99d0bf9` implementation. Integration remains held for independent result review.

**Approvals:** Not required at this risk level. The matched comparison-adoption handoff remains a separate prerequisite.

**State:** Ready for review
<!-- agent-workflow:end -->

## Baseline and next action

Planning branch: `work/sdk-host-boundary-authoring`, based on Core `9b8fd25`. The accepted offline baseline on Core `4c30a03` and Daymark `e5d6f4b` passed the installed Booking holdout, both-path linked repair, Daymark parcel diagnostics, Personal V1/V2 lifecycle and Team native linked/recovery controls. The separately run configured edit smoke also passed, including empty resolved settings and missing or stale witnesses. The [Core safety contract run](https://github.com/rore/keir-core/actions/runs/52928870467) passed on `9125fbe`.

Implementation bases: Core `56ad69eaa62628dd0df0527779d0178ebb7bc00a` and Daymark `17281275e9bbb293158fd494f5c1c8d4d09da45c`. Core's SDK and authoring example trees match `872232d`. Daymark contains that revision's offline SDK archive (`14f2cd20d61e3b1f8b2e1bba0f7790e149fad873d0d41327d430922f7078eeac`) and passed the [Native app checks](https://github.com/rore/keir-demo-app/actions/runs/52935975386).

## Implementation

Review branch in each repo: `feat/sdk-host-boundary-authoring`. `displayedCandidateEdit` shapes the exact provider claim, freezes it through correction, checks declared defaults and checks the settled offer. The shared turn supplies generic guidance. Daymark still admits the selected revision, resolves referenced projects and keeps native checks, local wording and persistence. The common guard does not widen the retained-source or checked-gap exceptions.

The configured replay deliberately changes an unrelated expected fact on the first attempt. Both paths reject the mismatch during actual example verification. During correction, both paths also reject a sibling rewrite.

## Evidence and remaining blocker

- The development archive passed 19 installed Core fixture tests, the configured, evaluation and stock/storage smoke checks, and six focused Daymark checks covering parcel scope, Personal V1/V2, Team native recovery and all three exact edit targets. The broader Daymark run reached 16 passing tests before timing out; it is not full-suite evidence.
- The final scratch archive (`b7812db3bd2807ce7d02ca723929c6ccc8bcf09817527ef946115b23275eea99`) changes only three SDK modules over the adopted package. The amended configured replay, four Core controls, the Daymark parcel scope probe and the Team link correction passed. Daymark's checked-in package and lockfile still point to the Phase 1 artifact. Push-mode Redline was gray with no boundary violations in either repo.
- Independent verification on a clean install of Core `4a5d285` reproduced a coherent first-attempt sibling rewrite through both SDK paths: alongside the wording change, the provider changed both the rule to hide an extra project and the prior example to expect that result. Both paths offered the rewrite. The fixed path replaced the prior valid offer, while the saved Draft remained unchanged. The installed test archive SHA-256 was `12fe82256bf45d6c45c6986e7f18d7d10d57b626ddae74f60849a14904c65803`. Reuse that failing replay for the regression: reject the linked program and expectation change, preserve the prior offer, and leave the saved Draft untouched.

## Bounded wording contract

An optional caller-supplied `edit.wording` names the hook, existing direct string return field and corresponding top-level string observation field. The shared turn validates it against the exact displayed revision and unambiguous case operations before provider dispatch. The normalized scope participates in the existing Send identity and cannot be changed by the provider or on replay. Before observation and before returning an offer, compare authored inputs against the pinned source with just the selected return and matching expected values replaced. A bad expression at that exact slot may use the existing diagnosed correction; the settled result must be constant text. Refuse out-of-scope changes without a fallback. An unconstrained edit remains reviewable free-form authoring and reports the changes in expected examples; it makes no wording-only claim.

Promote the independent red replay to installed coverage through both entry paths. Check the direct edit, corrected edit, coherent sibling rewrite on the first attempt and on retry, provider override, executable expression, stale scope and changed-scope replay. Confirm the prior offer and saved Draft and Live remain intact on rejection; confirm the unscoped replay reports the changed expected fact without saving. Leave the Daymark UI and checked-gap Proposal path unchanged. Use a distinct local package for verification and hold integration until independent review.

## Bounded wording candidate

- Daymark wrapper: `8caabd6b2c187a9e4acb06c8a230a6f500122177`. It forwards a constrained Send through the shared preparation guard and refuses the constraint when the exact source cannot be disclosed. Daymark's checked-in artifact and UI are unchanged.
- Offline `@keir/authoring@0.1.3-bounded-wording`: SHA-256 `ccad39555456348f65ec1cc1330d0596f3e6c442c4a1fcf95793e4925cefa63f`. All 88 installed files match staging; the adopted compiler, packets and Studio assets are unchanged. The test runtime is the Daymark-pinned `0.6.0-review-text` archive (`28cde43251478dc6c3ac820fb5fa80a1b5c7f57b8ac92b45e5817b9abdca5108`).
- The installed configured replay passes through both paths, including zero observations on disallowed candidates, direct wording, one correction, scope and defaults overrides, ambiguous scope and changed-scope replay. The unscoped replay reports the changed `shown` fact and leaves the Draft unchanged. Strict installed TypeScript, stock/storage and evaluation smokes, and five focused Core checks passed.
- Six Daymark compatibility controls passed on the preflight archive, including exact Draft and Live edits and the append-only Proposal. The Team link check returned `EXAMPLES_UNAVAILABLE` in two runs that overlapped Core testing. It passed when run alone on the held archive (64.9 seconds) and on the final archive (68.1 seconds). No deadline or fixture change was needed.

Tested Core source: `e0a8cc99bc2c71f47a697fa858e7b6d357c7e934`. The archive provenance ties that exact source tree to Daymark `8caabd6`. Independent result review requested; integration remains held.

Independent review held this result: a caller can change its own Send object while authorization is pending, before the SDK normalizes the edit. Capture the request and its nested edit and wording records at entry on both SDK paths. Keep authority checks ahead of validation errors and use the captured request for replay and execution. Add the mutation regression to the installed configured fixture, and align the Daymark browser fixture with the scoped prompt and tool shape.

The corrected offline candidate is `0.1.3-bounded-wording.1`, SHA-256 `fd370adb9d45d9cd2309744a0eb787516f1718f889c7f93f3d207168821d84cb`. Installed paired regressions preserve the original scope when an entry caller drops `wording` or changes a field in it while authority is pending. The provider sees the captured scope, no example observes the coherent extra change, and a replay with different scope is rejected. Session denial and both authority rediscovery controls also passed.

## Result review

Agent technical review: independent GO on Core `7b0762b` and Daymark tree `0400c356`. The reviewer checked the exact guard, command types, installed fixture and retained assets. Both paths also refused a coherent unrelated rewrite when the authority callback itself changed the caller's fields. The first provider request used the original wording scope, no example ran, and Draft and Live remained unchanged. The original fixed command replayed without dispatch; an unscoped replay was rejected.

Reviewed revision: Core `7b0762b95c49ec521fcab8127366c14182026d1e` (SDK subtree `25f7a6329f23af0882379334adfc57f2d0ef041e`) and Daymark `c709001822d9f1ff292874011709452cf245440d` (tree `0400c3568a2f602eca548a4307aa588e6199368a`).

Verification adequacy: Daymark's pin uses `fd370adb9d45d9cd2309744a0eb787516f1718f889c7f93f3d207168821d84cb`. The lockfile and all 88 installed files match its provenance. The independent archive `7252d8ddbc9a4017960341cc2f8f476c841d12c7f913d2387d232406bc367cac` uses canonical Git line endings; six text files differ only in line endings and all 62 bundled assets are identical. Daymark's two distribution checks passed. The browser changes keep the existing flows and check the exact generic edit tool fields at the JVM lot entry.

On the exact Daymark build and pin, focused Chromium passed “Personal Studio checks and replaces a native task save rule from the pinned Core packet” (31.4s) and “edition-3 Studio checks and selects a disjoint JVM mini-app” (1.1 minutes). Nine distribution checks and two compiler provenance checks passed.
