# Daymark: keep completed tasks focused on their results

<!-- agent-workflow:start -->
**Outcome:** A completed task shows its follow-up and receipt without a generic Studio shortcut, and Studio never shares the screen with a saved Task view.

**Target:** Daymark task details, saved Task view and Studio navigation.

**Scope:** Hide the completed-task shortcut and correct which screen and dialog are visible during navigation.

**Constraints:** Preserve follow-up access, receipt recovery, open-task Studio access, return focus, and unsaved edits. Do not change rule selection, task effects, permissions or storage.

**Completion criteria:** Completing a task still creates and opens the confirmed follow-up. The completed task has no Studio shortcut. Opening Studio from an open task in a Task view shows Studio alone; Back restores that task and its draft.

**Requirement baseline:** {"source":"work-record-initial","outcome":"A completed task shows its follow-up and receipt without a generic Studio shortcut, and Studio never shares the screen with a saved Task view.","scope":"Hide the completed-task shortcut and correct which screen and dialog are visible during navigation.","constraints":"Preserve follow-up access, receipt recovery, open-task Studio access, return focus, and unsaved edits. Do not change rule selection, task effects, permissions or storage.","completion_criteria":"Completing a task still creates and opens the confirmed follow-up. The completed task has no Studio shortcut. Opening Studio from an open task in a Task view shows Studio alone; Back restores that task and its draft."}

**Relationships:** {"schema_version":1,"sources":null,"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Simple

**Reason:** The changed application shell and regression paths are unclassified under Redline. The change is limited to navigation and presentation.

**Discovery:** The task shortcut uses the current global completion or creation selection, not the saved effect. The Task view and its detail dialog use independent flags that remain active after navigation to Studio.

**Material assumptions:** Existing reaction controls suffice for inspecting a completed task's result. Keep the saved Task view mounted but hidden while Studio owns the screen so its state and return target remain available.

**Plan:** Restrict the shortcut to open tasks. Make destination decide visibility for the Task view and task dialog; use the existing exact detail context when returning. Preserve the native reaction and receipt controls.

**Verification plan:**
- Completed task shows the confirmed follow-up without Studio → `lifecycle.spec.mjs`, real reaction during selection transition.
- Studio is the sole visible screen and Back restores task, draft and focus → `personal-review.spec.mjs`, checked Personal suggestion.
- Production client builds and type-checks → `npm run build`.

**Plan review:** Agent technical review: independent plan GO on Daymark `775100b`; verified both root causes and the existing return context. Explicitly check exclusive screen visibility, draft and focus.

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

## Implementation

Daymark now hides the Task view and task dialog while Studio is active. Back restores the open task from its original Task view, including when it is outside the project selected in Tasks. Completed details use their existing outcome and receipt controls.

## Evidence

The production build and all three focused Chromium journeys passed. The task completion produced its confirmed follow-up without a Studio shortcut. Opening Studio from an open result hid Tasks and the dialog; Back restored the original note and focus. The held receipt read still returned its original result after the rule was turned off in another tab. Normal Tasks and Customizations navigation still preserved native forms and focus.

## Result review

Agent technical review: independent GO for the presentation fix and preservation of the prior effect and navigation assertions.
Reviewed revision: Daymark worktree diff based on `775100b`.
Verification adequacy: exact follow-up readback, exclusive screen visibility, and restored draft and focus are all asserted and passed in Chromium.

Local serving remains on `3b5f1e6`. A cutover would switch only the Daymark build and launcher on the existing schema-28 database, with a verified backup and dispatch disabled.
