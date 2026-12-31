# Daymark: review the saved Task view as a first-time user

<!-- agent-workflow:start -->
**Outcome:** Task view options clearly belong to the control that opens them, and a first-use review checks ordinary paths alongside technical qualification.

**Target:** Daymark's saved Task view, plus the existing Core walkthrough guidance.

**Scope:** Review navigation from Tasks into saved views, task details and Studio; group view options with their trigger; document the missing review coverage.

**Constraints:** Use synthetic saved work without provider calls. Preserve settings, version selection, approvals, Restore and the separate new-view action.

**Completion criteria:** On desktop, phone and short landscape, opening options reveals a visibly connected panel and leaves the trigger in place. Users can reach settings, earlier versions and the task results with keyboard or pointer. Record concrete first-use observations and the paths left untested.

**Requirement baseline:** {"source":"work-record-initial","outcome":"Task view options clearly belong to the control that opens them, and a first-use review checks ordinary paths alongside technical qualification.","scope":"Review navigation from Tasks into saved views, task details and Studio; group view options with their trigger; document the missing review coverage.","constraints":"Use synthetic saved work without provider calls. Preserve settings, version selection, approvals, Restore and the separate new-view action.","completion_criteria":"On desktop, phone and short landscape, opening options reveals a visibly connected panel and leaves the trigger in place. Users can reach settings, earlier versions and the task results with keyboard or pointer. Record concrete first-use observations and the paths left untested."}

**Relationships:** {"schema_version":1,"sources":null,"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Simple

**Reason:** The Task view component and focused browser test are unclassified; the app change is presentation only.

**Discovery:** On the released build, More's summary is absolutely positioned at the right while its expanded controls flow from the left of the full-width row. The gap from the right edge of the version selector to the right edge of More was 557px at both desktop and short landscape widths.

**Material assumptions:** The native disclosure and its ordinary keyboard order suit these controls. Keep settings in normal document flow so long forms remain scrollable.

**Plan:** Label the disclosure View options and place its expanded controls together in a bounded panel ending beneath the trigger. Retain the existing editable settings, version picker and Restore. Compare before/after on the exact synthetic saved data. Add an independent first-use pass to the existing Core guide.

**Verification plan:**
- Connected panel and stable trigger at three sizes → compare browser rectangles and exercise the disclosure by keyboard and pointer.
- Settings, versions, Restore and return to results → replay the existing ranked/settings browser journey and check adjacent controls while options are open.
- First-use gaps → independent designer feedback and the existing Core guide.

**Plan review:** Agent technical review: GO on Daymark `775100b`; retain native disclosure and place expanded controls in normal flow so settings remain usable at narrow widths.

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

## First-use notes

- In the released build, opening More put version controls far from their trigger on desktop and short landscape. At 390×664, the controls also made a long vertical gap between the header and the view picker.
- The ranked view says “matching tasks” while deliberately showing non-matching titles after the matches. This is a wording problem in the results count, distinct from the disclosure layout.
- The header says “Edit task view” while the options panel says “Edit view settings.” The first opens Studio and the second changes settings without AI. Both routes work, but the labels do not tell a first-time user which route to choose.
- From a saved view that shows only open tasks, complete a task in its detail and close the dialog. On `3b5f1e6` at 1280×720, the saved view still offered to complete it. Leaving and reopening the view correctly removed it. The [live refresh fix](daymark-task-view-live-refresh.md) owns this separate first-use blocker.
- On a short screen, New task view opens an overlay that covers the first rows and includes unfinished setups. The name field remains usable; review whether the label makes the combined purpose clear.
- Opening a task from a saved view and going to Studio exposed incompatible screen states. The [task navigation fix](daymark-task-studio-navigation.md) also verifies the task's completion and follow-up without opening Studio.

## Evidence

The production build and five focused Chromium cases passed, including keyboard focus on the version selector and the existing settings and Restore checks. At 1280×720, 390×664 and 844×390, the **View options** trigger stayed in place and the version selector ended 13px from its right edge. The old gaps were 557px, 158px and 557px. The same layout passed with only one saved revision. The new panel stays in normal scroll flow.

## Result review

Agent technical review: independent screenshot and source comparison gave GO on the disclosure change at all three sizes.
Reviewed revision: Daymark worktree diff based on `775100b`.
Verification adequacy: the screenshots compare the same saved view before and after; the browser checks also exercise version selection, settings, Restore and return to Tasks.

**Merged in Daymark [`e5d6f4b`](https://github.com/rore/keir-demo-app/commit/e5d6f4b52e03f5456826d9b06345e100b5e4b80e).** The independent first-use walkthrough verified the options panel, Studio return and receipt-confirmed follow-up at all three sizes. The two editing paths now have clearer labels, and ranked counts distinguish the displayed tasks from title matches. The final stale-row and Team-context navigation regression passed; the completion lifecycle passed in 13.1s at its original 30s limit. [Main CI](https://github.com/rore/keir-demo-app/actions/runs/52930175008).

Nonblocking follow-ups: replace a one-choice version picker with plain status, let Escape dismiss options without losing settings edits, keep the header actions together below long phone titles, and clear the transient Restore confirmation when switching to Draft. The walkthrough used synthetic data and Chromium viewports. A physical phone and screen reader were not tested.
