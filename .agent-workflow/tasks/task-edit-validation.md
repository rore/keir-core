# Keep task edit errors visible

<!-- agent-workflow:start -->
**Outcome:** People can see what stopped a task edit from saving and fix it with the keyboard.

**Target:** Daymark `0e31d5fb70f89778874af99b083e45d8b52a9fa5`; Core `8b2cd9c8367de9cb1a365f23d75320084b7fe239`.

**Scope:** Task detail validation notices and focus in the existing task form, plus focused browser coverage.

**Constraints:** Preserve typed input, native validation and write behavior, add-task and uncertain-write recovery, and existing browser coverage. Use isolated fixtures. The developer does not publish or change the preview.

**Completion criteria:** At 390×844, 683×384 and 1440×900, a blank task title leaves an unobscured error and meaningful focus, preserves other edited fields, and allows correction and save by keyboard. Add-task and uncertain-write recovery still pass.

**Requirement baseline:** {"source":"Studio layout release review","outcome":"People can see what stopped a task edit from saving and fix it with the keyboard.","scope":"Task detail validation notices and focus in the existing task form, plus focused browser coverage.","constraints":"Preserve typed input, native validation and write behavior, add-task and uncertain-write recovery, and existing browser coverage. Use isolated fixtures. The developer does not publish or change the preview.","completion_criteria":"At 390×844, 683×384 and 1440×900, a blank task title leaves an unobscured error and meaningful focus, preserves other edited fields, and allows correction and save by keyboard. Add-task and uncertain-write recovery still pass."}

**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:extension-studio-design"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Simple

**Reason:** The intended `src/web/main.tsx` and `tests/e2e/native.spec.mjs` paths are gray under Core's Redline policy. One shared form and one browser regression are in scope.

**Discovery:** On the published layout, the task detail form renders its save error below the fields without the focused summary used for task creation. The release review found the error hidden by the footer on mobile and outside the short viewport, with focus falling back to the page.

**Material assumptions:** The existing error summary can serve both form modes without changing when saves are accepted or how uncertain outcomes recover. If the fix requires a change to those behaviors, return to planning.

**Plan:** Reuse the single focusable error summary before the title for both task form modes and remove the trailing edit-only alert. Tie focus to the error rather than task-object refreshes. Preserve draft state, the native required check, inline tag and due-time focus, PATCH behavior and the existing recovery actions.

**Verification plan:**
- Visible error, retained draft and keyboard correction → Reproduce server validation with a whitespace title and other unsaved input. Before any test scroll or refocus, assert unobscured geometry and actual focus. Tab to the title, correct and save by keyboard, and read back the retained edits at all three sizes.
- Adjacent behavior → Run the existing add-task, uncertain-write recovery and delayed edit guards in `tests/e2e/native.spec.mjs`. Build and check the final diff and Work Record with fresh Redline.

**Plan review:** Agent technical review: [GO](#plan-review).

**Approvals:** Not required at this risk level; no material behavior departure is proposed.

**State:** Ready for review
<!-- agent-workflow:end -->

The published Studio change and its original evidence are in the [Studio layout Work Record](studio-layout.md). The task edit error is a separate correction found in the release review. The manager owns the local demo cutover after verification.

## Plan review

The architect independently reviewed Daymark `0e31d5f` and Core `8b2cd9c` and gave **GO** for the plan above. Elevated / Simple stands. Independent result review is required for the fixed diff.

## Verification

Daymark candidate: `0e31d5fb70f89778874af99b083e45d8b52a9fa5` plus patch SHA-256 `582282271c5f6933740320b6e5a435fac99f7ba28cc2ca231028b1ebb570f217`. The patch changes only `src/web/main.tsx` and `tests/e2e/native.spec.mjs`.

- All three new viewport cases failed on the baseline because focus did not reach the error, then passed with the fix. They check that the error is unobscured, other draft input survives, and the task can be corrected and saved by keyboard.
- All 23 existing native browser cases passed in the broader run. Two of the new cases initially failed on a post-save selector; the corrected tests passed at all three widths.
- The build, Work Record checker and `git diff --check` passed. Redline reported GRAY with no boundary violations and a schema validation warning.

## Result review

Agent technical review: **GO.**

Reviewed revision: patch SHA-256 `582282271c5f6933740320b6e5a435fac99f7ba28cc2ca231028b1ebb570f217`.

Verification adequacy: The architect independently matched the patch and working diff, verified the baseline failures and final passing evidence at all three sizes, and confirmed the alert is visible and focused before any test scroll or refocus. Keyboard correction and readback preserve the edited note. The 23 existing native checks passed, including create and uncertain-write recovery. Validation and write behavior are unchanged.

## Integration

[Daymark `dda63f4`](https://github.com/rore/keir-demo-app/commit/dda63f434bc93370d880f36c936e9afef7c52b3f) contains the exact reviewed fix on the published Studio layout base. The designated local demo stays on its previous build until the combined revision passes hosted verification.
