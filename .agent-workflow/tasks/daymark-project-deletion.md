# Let people delete a Daymark project

Owning feature: [native task app](../../roadmap/features/native-task-app.md). Baseline: Daymark `48ab9e3`.

<!-- agent-workflow:start -->
**Outcome:**
A person can delete a project they own or administer from Project settings, after a clear confirmation.

**Target:**
Daymark native projects and the retained demo.

**Scope:**
A Delete project action and confirmation; one authorized delete request; a deletion time on projects with an upgrade; hiding deleted projects from every native, rule and Studio path; tests and one design-guide section.

**Constraints:**
Receipts, rule history and AI spending stay intact. Only a Team admin or the Personal owner can delete. No restore screen, bulk deletion or change to rule authority. No paid AI calls.

**Completion criteria:**
A deleted project and its tasks are unavailable to every member and to its rules, and no other saved row changes. A Personal rule that names a deleted project stays readable and has no effect there. The last Personal project, and a Team project the assistant is working in, cannot be deleted. Upgrade from the previous database version keeps every row. Browser checks pass at wide and 390 px widths, and the existing demo is updated with a backup and unchanged-data check.

**Requirement baseline:**
{"source":"owner request to delete a project from the app","outcome":"A person can delete a project they own or administer from Project settings, after a clear confirmation.","scope":"A Delete project action and confirmation; one authorized delete request; a deletion time on projects with an upgrade; hiding deleted projects from every native, rule and Studio path; tests and one design-guide section.","constraints":"Receipts, rule history and AI spending stay intact. Only a Team admin or the Personal owner can delete. No restore screen, bulk deletion or change to rule authority. No paid AI calls.","completion_criteria":"A deleted project and its tasks are unavailable to every member and to its rules, and no other saved row changes. A Personal rule that names a deleted project stays readable and has no effect there. The last Personal project, and a Team project the assistant is working in, cannot be deleted. Upgrade from the previous database version keeps every row. Browser checks pass at wide and 390 px widths, and the existing demo is updated with a backup and unchanged-data check."}

**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:native-task-app"}],"pull_requests":[]}

**Risk:** Elevated
**Complexity:** Moderate
**Reason:**
The change adds a database column with an upgrade and touches the shared project access check. It narrows access only, and follows the existing deletion pattern for customizations. Several components read projects, including the workers that run queued rule work.

**Discovery:**
Tasks, receipts, rule revisions and AI spending rows refer to projects, so erasing rows would break history or change the spending total. Customizations already use a deletion time. Most paths go through one project access check; six Personal queries do not. Studio also reads project names for saved examples, so a plain access refusal would blank the readable summary of a rule that still works.

**Material assumptions:**
Hidden rows are acceptable in this local demo, and the design guide says so. An event already waiting in a deleted project stays saved and unstarted. The first candidate assumed this already happened; review showed that shared rules still started, so the claim now checks the project.

**Plan:**
1. Add the deletion time, the upgrade and the access check; close the six direct queries.
2. Never start rule work queued in a deleted project, and leave deleted projects out of the report of rules in use.
3. Keep saved Personal rules readable when they name a deleted project.
4. Add the request, menu action and confirmation. Say “deleted” only after a successful request.
5. Test, review, publish, then update the retained demo with a backup and unchanged-data check.

**Verification plan:**
Authority and hiding → service and HTTP tests for owner, admin, member, outsider, changed session and origin; compare every other table before and after.
Rules → a real two-project Personal rule before and after deleting each project, including an event captured before deletion.
Upgrade → reopen a previous-version database, then a copy of the retained demo data.
Screen → browser cases at 1440 and 390 px, including Cancel focus, Escape, a lost reply and the last Personal project.

**Plan review:**
The independent architect approved the plan and the technical result for `9dbb24c`, after three findings on `e874111` were fixed.

**Approvals:**
The owner asked for this action. Existing delivery and demo-update authority applies.

**Exceptions:**
—

**State:** Ready for review
<!-- agent-workflow:end -->

## Evidence

Delivered as Daymark `9dbb24c` on `48ab9e3`.

**Review.** The first candidate, `e874111`, had three faults: shared rules queued before a deletion still started, a missing project was always reported as deleted, and the report of rules in use counted deleted projects. Each fix has a test. The queued-work tests fail without the fix.

**Tests on `9dbb24c`.** Browser: 367 passed, 12 skipped. Node: 912 passed, 14 skipped, with six files at a time.

**Failures seen on the way.** Two Node runs at the default parallelism failed. The first had one outdated comparison, now corrected, and two shared before-create cases that ran out of time. The second had two different cases, in the example checks. That file then passed three times alone, and neither pair failed in the complete run with six files at a time. Machine load is the likely cause, but it is not proven.

**Upgrade.** A copy of the retained demo data opened without errors. Deleting a Team project there changed no other saved row.

**Published.** The hosted run on `9dbb24c` passed.

**Retained demo.** Updated at the owner's request, with a backup taken first. The update went straight to `71404f6`, which adds only web page changes on top of `9dbb24c`. The database moved from version 24 to 25. All 705 saved rows kept every earlier value, and no project was marked deleted. The app opened as each demo person without errors, and Project settings shows Delete project.
