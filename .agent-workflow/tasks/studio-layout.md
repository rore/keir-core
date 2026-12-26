# Finish the Daymark Studio layout

<!-- agent-workflow:start -->
**Outcome:** Personal and Team authors can read the conversation, find the current draft and its evidence, and finish the rule lifecycle in the revised Studio layout.

**Target:** Daymark base `06e1ee7bb8e8e9da02f453b121eec54a6cda30d5`, inherited local HEAD `48b7447f3a803e684f149d5e46632a4acfbcce6e` plus working changes; Core record base `5538135a541971df3b8266caf986627d11e6d138`.

**Scope:** Continue the inherited layout in existing Studio and app components, styles, affected browser and Node tests, and Studio design guidance.

**Constraints:** Preserve saved work, exact evidence and receipts, account and project scope, and separate Confirm and check, Approve and Turn on actions. Keep existing behavioral assertions, time limits and coverage. Use scripted transport and isolated data. No backend or packet changes, paid calls, publication or live preview changes in this continuation.

**Completion criteria:** Personal and Team journeys pass at mobile and desktop widths. Current and proposed rules, full evidence, history, recovery and settings remain reachable; focus, unsent text and reading position survive the relevant transitions. Review and activation remain separate, and known browser failures are resolved with equivalent coverage.

**Requirement baseline:**
{"source":"Studio layout continuation handoff, 2026-12-26","outcome":"Personal and Team authors can read the conversation, find the current draft and its evidence, and finish the rule lifecycle in the revised Studio layout.","scope":"Continue the inherited layout in existing Studio and app components, styles, affected browser tests and Studio design guidance.","constraints":"Preserve saved work, exact evidence and receipts, account and project scope, and separate Confirm and check, Approve and Turn on actions. Keep existing behavioral assertions, time limits and coverage. Use scripted transport and isolated data. No backend or packet changes, paid calls, publication or live preview changes in this continuation.","completion_criteria":"Personal and Team journeys pass at mobile and desktop widths. Current and proposed rules, full evidence, history, recovery and settings remain reachable; focus, unsent text and reading position survive the relevant transitions. Review and activation remain separate, and known browser failures are resolved with equivalent coverage."}

**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:extension-studio-design"}],"pull_requests":[]}

**Behavior changes:**
[{"target":"task-context.scope","classification":"coverage-only","before":"Continue the inherited layout in existing Studio and app components, styles, affected browser tests and Studio design guidance.","after":"Continue the inherited layout in existing Studio and app components, styles, affected browser and Node tests, and Studio design guidance.","reason":"The [approved plan addendum](#addendum-and-focused-recheck) adds focused Node checks for rule comparison keys, Personal wording, and the title edit with the pinned packet. These verify the existing rule review and scope requirements without changing product behavior."}]

**Risk:** Elevated

**Complexity:** Moderate

**Reason:** Redline reported GRAY on the 45-path inherited Daymark delta, including the Personal and Team Studio entry points and browser tests. This is one UI delivery across several components with unresolved browser failures.

**Discovery:** The inherited base includes the separate list-wording delivery. The layout delta from that base is UI, tests and one design guide. The serial browser run reproduced three failures recorded under [Handoff](#handoff). Both Team first-use checks passed.

**Material assumptions:** The existing layout can be finished without changing authoring or native lifecycle semantics. If a failing browser check exposes a needed change to approval, authority, or verified behavior, stop that change and return it to planning.

**Plan:** Preserve the inherited checkout and recover the selected design and prior evidence. Reproduce the failing cases on isolated fixtures. Keep the saved base reachable from the proposal, label it by its actual status, and give the current proposal card the current offer and comparison when available. Fix behavior in the existing components or update locators for intentional design changes while keeping outcome assertions. Obtain independent review of the amendments before further product edits and review the final diff and evidence before integration.

**Verification plan:**
- Rule comparison, wording and title edit → Run the three focused Node checks under [Plan review](#plan-review), using the pinned packet for the title edit.
- Personal and Team journeys, including current and proposed rules, full evidence, history and settings → Run the affected scripted browser suite at 390 and 1440 px and check a populated short window.
- Focus, unsent text, reading position, and separate review, approval and activation → Verify keyboard reachability, real hit targets, navigation and the stale and ambiguous outcomes in the approved addendum.
- Known failures and retained coverage → Reproduce the focused cases first, compare changed assertions against the base, then run the affected suite and build. Record the exact final revision, renders and results and rerun Redline on the final changed paths.

**Plan review:** Agent technical review: [GO after focused recheck](#plan-review). Independent technical result review is still required.

**Approvals:** Not required at this risk level. Material behavior departures require a new decision.

**State:** Ready for review
<!-- agent-workflow:end -->

## Handoff

The replacement Daymark developer accepted implementation and tests after the outgoing developer stopped. The designer retains independent UX review. The architect owns independent technical result review on the final candidate. The manager coordinates acceptance and any separately authorized integration.

The incoming developer verified the existing Daymark `studio-layout` worktree at the recorded HEAD and base, including its inherited uncommitted work and pickup evidence. The corrected candidate passed both focused reviews. The user authorized publication to `main`. Preview changes and walkthrough recapture remain outside this delivery.

The serial pickup run recorded three failures and three passes, including both Team first-use checks:

- `studio-active-inspection.spec.mjs:69`: active behavior must use its approved proof, and failed reread must not show cached draft or active results.
- `studio-inline-exact-review.spec.mjs:107`: competing approval must not substitute proof during turn-on.
- `studio-visual-polish.spec.mjs:200`: chat and actions must stay usable at 683×384.

## Plan review

The independent reviewer inspected Daymark `06e1ee7` through `48b7447` and the inherited working changes. The verdict is **AMEND**. Elevated risk and the recovery approach stand.

1. Run `tests/rule-changes.test.mjs` (3 of 5 failed on part and field keys), `tests/rule-description-view.test.mjs` (3 of 15 failed on Personal wording), and the packet-backed title edit in `tests/mini-app-examples.test.mjs`, which asserts the old shape. Preserve exact before/after and scope assertions.
2. In `SharedCompletionStudio.tsx`, keep the saved base readable while a proposal is open, even when the rule is off, an older version is active, or comparison is unavailable. Use the current offer for the live proposal card. Check the card and Rule pane, fresh starts, gaps alongside Confirm, and navigation back. Update the folded-control assertions in `customization-first-use.spec.mjs` for the intended layout without losing coverage.
3. Test stale evidence, approval and generation separately from a lost response and failed readback. Do not resubmit automatically. Require a freshly verified rule and proof before a new click, and do not report “not saved” for an ambiguous outcome. Keep timeouts, outcome assertions and real focus and hit-target checks. Record the failing cases and final revision. The server and packet are outside scope.

### Addendum and focused recheck

1. Run all three named Node checks first, using the pinned packet for the title edit. Assert semantic part and field keys, exact before/after title and Personal scope. Distinguish stale test expectations from incorrect behavior.
2. Exercise the current offer and an older reply in both panes. Cover an active or off saved base, an older version in use, unavailable comparison and a fresh start. Verify the correct version and status, an explicit unavailable notice, and visible gaps before Confirm. Check that keyboard navigation returns to the proposal with the draft intact and older folded reviews remain read-only.
3. Vary proof, approval and generation independently before dispatch and at write conflict. Reject stale activation and state that it failed only on definite rejection. Drop the write response and fail readback: keep the outcome unknown, perform only a read-only check, and require a verified current rule and proof before allowing another explicit click. Preserve time limits, outcome assertions, and real focus and hit-target checks. Use existing isolated fixtures.

**GO.** The independent reviewer rechecked the amended scope and all three checks against Daymark `06e1ee7` through `48b7447` and the 45-path inherited delta. Elevated risk stands. Final independent technical result review is required.

## Verification

**Candidate:** Daymark `48b7447f3a803e684f149d5e46632a4acfbcce6e` plus the cumulative 48-path delta from `06e1ee7bb8e8e9da02f453b121eec54a6cda30d5`. The frozen patch SHA-256 is `f1978bf107d2415bdfbdb372a0db0d007e58fb77494bffa0547e455467912176`.

- Build passed (`index-QJnU3i1U.js`, `index-CaFUgv1s.css`). All 21 focused Node checks passed, including the title edit with the packet from Core `5538135`. The optional full Node run exceeded its outer timeout.
- All 341 distinct affected Chromium cases have passing evidence across the initial mixed-revision sweep and follow-up runs, matched by test title. The initial sweep hit its outer timeout; earlier failures passed targeted final-batch reruns. The two skipped JVM cases passed separately: read-only catalog and the lot journey with exact draft and evidence, using pinned Core fixtures and the verified JVM runtime 0.5.1.
- Redline reported GRAY and no boundary violations, with a schema validation warning. The Work Record checker and `git diff --check` passed.

### Corrected candidate

The cumulative patch SHA-256 is `7dba4b3b8f6914ff0f6343abdfe62602e8c271bc1a463fc65c6e2000e4f4bf93`. The 11-path delta from the initial technical review has SHA-256 `3cb584ad7f7f4b51c76c33d10b238195edaac0e1123bc4eff70dd4a0753ed01b`. The earlier snapshot is preserved.

- The TypeScript/Vite build passed. The three fixed-build browser batches passed 11/11, 4/4 and 3/3. They cover Personal and Team recovery after a committed activation loses its response, held stale responses, Rule pane opening and reading position, Personal first use, and example coverage wording across viewport sizes.
- An earlier focused batch passed 26/26, including all six proof, approval and generation boundary combinations and competing approval. Later edits did not change the activation checks at the write boundary. Earlier 341-case browser and 21-case Node evidence applies where the covered behavior did not change.
- Redline again reported GRAY with no boundary violations and a schema validation warning. The Work Record checker and `git diff --check` passed. Updated renders cover both scopes’ verified and unverified states, the Rule pane, the Personal name and the example coverage wording.

Both focused rechecks passed on the corrected snapshot. No single full run on that snapshot is claimed.

## Result review

Agent technical review: **GO after focused recheck.**
Reviewed revision: cumulative patch `7dba4b3b8f6914ff0f6343abdfe62602e8c271bc1a463fc65c6e2000e4f4bf93`.
Verification adequacy: The architect matched the working diff and the 11-path amendment against both snapshots and closed all three findings below. Personal and Team readback reverified the committed selection and proof after a lost response and failed GET, with a single activation POST. A late reply leaves the open example and its proof read-only in place until the author chooses the current review. All six activation boundary combinations and competing approval are covered. Three additional independent Chromium checks passed on `index-X7TyDAFw.js`, covering approved-run remount, example gap wording and the composer at 1440×1000, and overview statuses. Host behavior and the separate decision steps are unchanged.

### Initial findings on `f1978bf1`

1. **Unknown activation:** After a committed activation loses its response and the readback fails, Personal Studio showed an unknown-outcome warning alongside “Approved · Off” and instructions to turn the rule on. Shared Studio also retains claims based on the unverified snapshot. Suppress or explicitly mark stale status and next-step claims until readback succeeds. For both paths, retain the existing pre-commit failure checks and add a case that commits, loses the response and fails the first readback. Verify a subsequent GET restores “In use” without another activation POST.
2. **Reading continuity:** A late reply can replace the exact evidence already open in Personal Studio. Preserve the expanded example and its original proof, read-only and at the same reading position, and give the author an explicit route to the latest verified review. Test a held late reply, no decision on stale evidence, and the explicit transition to fresh review.
3. **Activation coverage:** Add or identify the missing generation-only check before dispatch and proof invalidation and approval removal checks at the write boundary. Preserve the existing conflict and recovery coverage.

The corrected candidate above resolves these findings. Previous passing runs remain evidence for unaffected behavior.

## UX result review

**Independent UX GO** on Daymark patch `e5eadf6400f32b8c1c4a396436eae657fe61dd212d0c08833e8e300b7d03d199` (SHA-256). The designer checked Personal and Team captures at 390 and 1440 px and a short 683×384 window. Conversation and Rule were discoverable; draft and active states, example results and gaps, separate approval and activation, and refusal versus unknown outcomes were clear. History and member views exposed the appropriate controls. Focus and hit targets relied on the developer's scripted results.

The patch submitted for the initial technical review changes only the JVM lot test in `tests/e2e/shared-completion-studio.spec.mjs` relative to the UX-reviewed patch. Recheck UX where the technical corrections change the reviewed interactions.

**Targeted polish before owner preview:** Preserve the frozen technical-review snapshot before making two presentation fixes. In Personal Studio, show the full rule name once, let it wrap, and keep Personal as the scope label. Use “Example coverage” or “What these examples cover” when no specific gap is known; retain actual gap lists and counts. Recheck the delta at 390 and 1440 px and 683×384. Send the renders for focused UX review and the exact delta for technical review.

**Scoped UX GO on corrected patch `7dba4b3b`.** The designer reviewed the supplied renders, assertions and passing test records. The Rule pane opens at the top after a delayed read, the full Personal name appears once with its scope, and neutral example coverage remains distinct from specific gaps. Both scopes show uncertainty after a lost activation response and require a read-only check before showing verified status. A late reply preserves the open example within 2 px, removes stale decisions and requires an explicit move to the latest saved examples.

**Nonblocking:** The notice and action for newer examples can be above the viewport when the reader is deep in the earlier examples. A compact rule-header link could make the update easier to find without moving the reader.

## Integration

The user authorized publication to `main` on 26 December 2026. [Daymark `0e31d5f`](https://github.com/rore/keir-demo-app/commit/0e31d5fb70f89778874af99b083e45d8b52a9fa5) is a single commit on the verified `06e1ee7` base. The commit's binary diff matches the reviewed `7dba4b3b` patch byte for byte. Hosted CI runs for the published revision; the preview is unchanged.
