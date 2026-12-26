# Finish the Studio release polish

<!-- agent-workflow:start -->
**Outcome:** Personal and Team authors can read rule status, recovery notices and version history without redundant controls or misleading messages.

**Target:** Daymark `dda63f434bc93370d880f36c936e9afef7c52b3f`; Core `0d72e1752210736ef53c8a6eb28058f19fcb0e6f`. Batch with the separately reviewed Studio test readiness correction.

**Scope:** The eight presentation findings from the joint Studio release review, in existing Studio components, styles and affected tests.

**Constraints:** Preserve saved and historical evidence, genuine incoming-reply indicators, focus and reading position, existing versions and review access, uncertain-decision readback, separate human decisions, and test coverage. Use local scripted fixtures. No server, packet, provider, preview or walkthrough changes in this implementation.

**Completion criteria:** The eight findings below are checked in their affected Personal and Team views. Rule actions no longer offer a misleading message jump, the uncertain-decision notice is readable, distinct active proof remains reachable, and version management works with and without restore targets.

**Requirement baseline:** {"source":"Joint Studio release review","outcome":"Personal and Team authors can read rule status, recovery notices and version history without redundant controls or misleading messages.","scope":"The eight presentation findings from the joint Studio release review, in existing Studio components, styles and affected tests.","constraints":"Preserve saved and historical evidence, genuine incoming-reply indicators, focus and reading position, existing versions and review access, uncertain-decision readback, separate human decisions, and test coverage. Use local scripted fixtures. No server, packet, provider, preview or walkthrough changes in this implementation.","completion_criteria":"The eight findings below are checked in their affected Personal and Team views. Rule actions no longer offer a misleading message jump, the uncertain-decision notice is readable, distinct active proof remains reachable, and version management works with and without restore targets."}

**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:extension-studio-design"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Moderate

**Reason:** UI and browser paths are gray under Core Redline. The changes span both Studio views and affect access to saved evidence and decision recovery.

**Discovery:** The joint rendered review verified first-open behavior, keyboard decisions and committed activation readback after a lost response. It found the remaining presentation issues listed below. The later task-edit correction does not touch Studio.

**Material assumptions:** The issues can be corrected in the presentation layer. If a fix needs to change evidence, persisted data or decision semantics, stop that item and report it before widening scope.

**Plan:** Preserve the focused readiness patch and its evidence before editing. Fix the eight reported items together using the existing notice, navigation, formatting and version controls. Change only displayed wording and layout for the copy findings. Keep proof navigable whenever it is not already shown, and distinguish an empty restore list from one that has more pages.

**Verification plan:**
- Navigation, evidence and uncertain decisions → Exercise Personal turn-on and turn-off, a genuine incoming reply, same and distinct active proof, and Team lost-response and off states. Check focus, real hit targets, context and read-only recovery.
- Wording, restore options and header alignment → Use scripted rules and versions at phone and desktop sizes, including a short window. Check shown and hidden restore controls, existing saved wording, and actual layout. Send targeted renders for UX review.
- Combined release → Run the focused affected checks and build. Record exact patches and Redline; request independent technical result review. Use the normal hosted run on the combined published revision.

**Plan review:** Agent technical review: [GO](#plan-review).

**Approvals:** No material behavior departure is proposed.

**State:** Ready for review
<!-- agent-workflow:end -->

## Joint review findings

1. Personal phone: after Turn on or Turn off, restrict the **New messages** jump to Conversation rather than offering it in Rule for the action just completed. Preserve genuine incoming-reply indication.
2. Team desktop: place the uncertain-decision warning in the existing padded notice style. Keep **Check saved work** and the same decision guard.
3. Personal: remove the duplicate **View what’s in use** when that same verified version is already shown. Keep access to exact proof and a distinct active version.
4. Team: omit redundant **No rule is in use** in the selected rule detail when the turned-off status already says it. Keep the meaningful empty and unknown states.
5. Start displayed text after **Only when** with a capital letter without altering source or saved evidence.
6. Make the due-date change label and missing prior value read clearly in the existing display.
7. Do not render an empty **Restore an earlier version** picker. Preserve valid options and paging.
8. Align the second row of phone header actions consistently across rules.

The manager owns publication and the backed local update. The [readiness correction](studio-rule-readiness.md) remains separately reviewable; do not rerun full CI for each patch.

## Plan review

The architect gave **GO** on Daymark `dda63f4` and Core `0d72e17`. Elevated / Moderate stands. Apply these details within the approved UI-only scope:

- On narrow screens, offer the message jump only while Conversation is visible. Preserve genuine unread replies, desktop split view, reading position, return focus and the unsent draft.
- Hide duplicate **View what’s in use** only when visible, verified evidence matches both the selected revision and the approved evidence ID. Keep the control for different runs on the same revision, pending or failed reads, and the existing operator fallback.
- Style the existing Team warning. Keep **Check saved work** in both panes, cover failures before and after the write, and make no repeat POST or stale status claim. Omit redundant off text only when the turned-off status is visible and the active Team selection is verified off.
- With no restore targets, keep **Load earlier restore choices** if a cursor exists. Without a cursor, hide the empty restore section. Preserve explicit restore and generation checks.
- Apply capitalization and due-date wording in both displays without changing saved literals or unrelated fields. Check real hit targets and keyboard focus in phone and short layouts. Rerun the approved readiness scenario if the header geometry changes; review the combined result separately.

## Verification

Daymark base `dda63f434bc93370d880f36c936e9afef7c52b3f`. The polish patch SHA-256 is `bafcf3b92c6b8a056bc60fc3ed835af8ae0b93464896e8a73ab4543d7f4f6b80`. The combined patch SHA-256 is `218aca26d7422c014993b66d13942eff2290a27a58ef33e0e37f7c5d9c758b64`; it includes the separately approved readiness patch unchanged.

- Build and 20 wording unit checks passed. Redline reported GRAY with no boundary violations and a schema validation warning. The Work Record checker and `git diff --check` passed.
- The broader browser batch passed 32 cases, including the readiness check with the updated header, keyboard and draft continuity, Team lost responses before and after a commit, verified off status, restore paging and real short-window hit targets. Its one failure was a new due-date fixture that omitted the expected linked child’s due date.
- The final targeted batch passed all five cases, including the corrected pinned-packet due-date fixture in both panes, active proof identity and failed reads, and elapsed clock cases. Independent review reconciled 36 distinct browser passes across the batch logs. The reviewer also passed the separate narrow restore and restart check and all three supported-rule hook journeys, bringing the total to 40 distinct cases. No single full final run is claimed.
- The rendered review evidence covers the Personal turn-on and turn-off results, Team unverified and off states, restore sections with and without targets, long and short headers, and due-date wording.

## UX result review

**UX GO** on polish patch `bafcf3b9` and combined patch `218aca26`. The designer reviewed the supplied renders and assertions across 320, 390, 683 and 1440 px and found no remaining blocker across the eight findings. The due-date comparison passed after the fixture correction. The Team comparison retains exact UTC timestamps. Clearer timezone formatting is a nonblocking follow-up.

## Result review

Agent technical review: **GO for integration.** All eight findings are addressed without a material change to behavior.

Reviewed revision: combined patch SHA-256 `218aca26d7422c014993b66d13942eff2290a27a58ef33e0e37f7c5d9c758b64` on Daymark `dda63f4`.

Verification adequacy: The architect matched the working diff and all three patch digests. The active-proof link is hidden only when the visible proof matches the verified selection and approval; other paths remain available. Team recovery preserves the single activation write and read-only check, and an independent failed reread after turning a rule off still showed an unverified state. Review also confirmed restore paging, genuine unread replies, wording, focus and narrow layouts.

## Integration

[Daymark `076123e`](https://github.com/rore/keir-demo-app/commit/076123ec9cbc16e8da80e17bfd5828ea1ca9a72e) combines the exact reviewed polish and readiness patches. [Hosted verification](https://github.com/rore/keir-demo-app/actions/runs/51968887265) passed on that commit. An isolated Team journey also prepared, checked and replaced a rule using the pinned Core `5538135` packet and scripted replies.

The authorized local update serves the exact built assets at the usual URL. The backup passed SQLite integrity and foreign-key checks. All 38 tables, the schema at version 25, and Assistant settings were unchanged after startup and readback. All three demo accounts could read projects, saved customizations and Assistant setup. The previous build, `71404f6`, was rehearsed as a rollback on a copy of the schema 25 database. No paid authoring calls were made; this verifies the Studio release, not broader live-provider qualification.
