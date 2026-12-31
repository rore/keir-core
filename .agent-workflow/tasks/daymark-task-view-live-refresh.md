# Daymark: refresh saved views after task detail changes

<!-- agent-workflow:start -->
**Outcome:** A saved Task view reflects a confirmed task change made in the detail dialog without requiring the user to leave and reopen the view.

**Target:** Daymark task detail and saved Task view.

**Scope:** Refresh the selected saved view after an acknowledged detail save or completion, and after the detail resolves an affected task from its confirmed outcome.

**Constraints:** Recompute from the existing authorized read. Preserve version, settings, approvals, task draft protections and receipt reconciliation. Do not retry any write.

**Completion criteria:** Complete an open task from a saved view's detail dialog, then close it. The view no longer offers to complete that task, and remains selected.

**Requirement baseline:** {"source":"work-record-initial","outcome":"A saved Task view reflects a confirmed task change made in the detail dialog without requiring the user to leave and reopen the view.","scope":"Refresh the selected saved view after an acknowledged detail save or completion, and after the detail resolves an affected task from its confirmed outcome.","constraints":"Recompute from the existing authorized read. Preserve version, settings, approvals, task draft protections and receipt reconciliation. Do not retry any write.","completion_criteria":"Complete an open task from a saved view's detail dialog, then close it. The view no longer offers to complete that task, and remains selected."}

**Relationships:** {"schema_version":1,"sources":null,"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Simple

**Reason:** The changed app shell and results component are unclassified presentation paths. Native writes and evidence remain untouched.

**Discovery:** The exact released build shows the completed task as open after closing its dialog. Reopening the saved view removes it. The view's inline completion refreshes its results; a successful detail completion only updates the native project list and search.

**Material assumptions:** A confirmed change can trigger an authorized, bounded read of the selected revision. A failed read is already handled in the view without retrying any write.

**Plan:** Pass a refresh counter to the active view's results. Increment it for confirmed detail mutations and affected-task readback from that dialog. Keep the chosen view and use the current loader; preserve the independent inline-completion path.

**Verification plan:** Completing a task from the saved view's dialog removes it without reopening the view → add this path to the existing ranked Chromium journey and verify the native saved task.

**Plan review:** Agent technical review: GO, with the refresh before any active-project filter so a receipt affecting a different authorized Personal project still refreshes the view.

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

## Evidence

The production build and the ranked Task view and native reaction Chromium journeys passed. The ranked test completes the task through its dialog, closes it, verifies the remaining exact order and focus on the view heading, reads the completed native status, and compares the saved selection and approval rows. No new Send is made. The same before/after review on a retained synthetic store confirmed that the stale Complete control is gone.

## Result review

Agent technical review: independent GO for reloading the exact authorized result and refreshing receipt-confirmed effects before the selected-project filter.
Reviewed revision: Daymark worktree diff based on `775100b`.
Verification adequacy: the final Chromium regression includes the focus assertion and readback checks, and does not replay completion.
