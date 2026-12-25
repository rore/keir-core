# Show real progress while the assistant works

Owning feature: [Extension Studio design](../../roadmap/features/extension-studio-design.md). Baseline: Daymark `c637e6b`.

<!-- agent-workflow:start -->
**Outcome:**
While the assistant works on a request, Studio shows which step is running and how long it has taken, so the wait does not look stuck.

**Target:**
Daymark Customization Studio and the retained demo.

**Scope:**
Report the running step and elapsed time from the live request; show them as a pending reply with a one-line strip beside Stop; keep reading after a failed read; tests and one guide sentence.

**Constraints:**
Steps must come from the real request, with no estimated progress bar. No change to storage, schema, provider requests, call limits, checks, approval or the retired Studio screens. Respect reduced motion and keep the ticking time out of the announced status. No paid AI calls.

**Completion criteria:**
The server reports writing, checking, correcting and checking again as they happen, and nothing once the request settles. The page shows them at wide and 390 px widths with Stop reachable. A lost connection is shown and the reply still appears after it returns. Build, Node and browser suites pass, and the existing demo is updated with a backup and unchanged-data check.

**Requirement baseline:**
{"source":"owner request to make the assistant wait not feel stuck","outcome":"While the assistant works on a request, Studio shows which step is running and how long it has taken, so the wait does not look stuck.","scope":"Report the running step and elapsed time from the live request; show them as a pending reply with a one-line strip beside Stop; keep reading after a failed read; tests and one guide sentence.","constraints":"Steps must come from the real request, with no estimated progress bar. No change to storage, schema, provider requests, call limits, checks, approval or the retired Studio screens. Respect reduced motion and keep the ticking time out of the announced status. No paid AI calls.","completion_criteria":"The server reports writing, checking, correcting and checking again as they happen, and nothing once the request settles. The page shows them at wide and 390 px widths with Stop reachable. A lost connection is shown and the reply still appears after it returns. Build, Node and browser suites pass, and the existing demo is updated with a backup and unchanged-data check."}

**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:extension-studio-design"}],"pull_requests":[]}

**Risk:** Elevated
**Complexity:** Simple
**Reason:**
Unclassified Demo paths have an Elevated floor. The change adds one read-only field to an existing response and changes presentation. It does not affect authority, persistence or provider calls.

**Discovery:**
A request makes at most two provider calls. In recorded walkthroughs it took 21 to 56 seconds, with one unchanging line of text. The run already records a checkpoint before every provider call and every check, and the page already reads the conversation four times a second. The real step was therefore known but not shown. Reading also stopped for good after one failed read, so a brief connection loss left the page waiting forever although the reply was saved.

**Material assumptions:**
A second provider call in one request is always the single correction. The step matters only to the process running the request, so it can stay in memory.

**Plan:**
1. Keep the current step on the live request and return it with the elapsed time while the request runs.
2. Show the steps as a pending assistant reply, and the current step, time and Stop in the strip above the message box.
3. Retry lost reads and say when Daymark cannot be reached. Stop reading when Daymark refuses the read.
4. Test, review, publish, then update the retained demo with a backup and unchanged-data check.

**Verification plan:**
Real steps → read the conversation during the first and second scripted provider calls and after settling.
Waiting page → hold the scripted reply and the compile at 1440 and 390 px; check the current step, time, visibility and Stop.
Lost reads → block reads while the reply arrives, then require the proposal with one provider request. The test must fail with the earlier read loop.

**Plan review:**
Agent technical review: GO for this Elevated/Simple plan, including the step source and the access boundary.

**Approvals:**
The owner asked for this improvement. Existing delivery and demo-update authority applies.

**Exceptions:**
—

**State:** Ready for review
<!-- agent-workflow:end -->

## Evidence

Candidate: Daymark `48ab9e3` on `c637e6b`. The build passes. The full browser suite passes: 373 passed, 2 skipped. The full Node suite passes: 920 tests, 906 passed, 14 skipped. The Node test reads writing, checking, correcting and checking again from the running request, and nothing after it settles. No paid AI calls were made.

Browser cases for the wait:

- Steps, time and Stop at 1440 and 390 px, then lost reads while the reply arrives. This case fails with the earlier read loop.
- A refused read ends the wait. Checking saved work resumes it. Losing Team access closes Studio.
- A late answer cannot undo a newer refusal, and a late refusal cannot undo a newer answer. This case fails when the ordering line is removed.
- A refused read while a draft is being saved keeps the warning not to confirm again. The saving state is a patched response, because the real one passes too quickly to hold.

The waiting screens were inspected at both widths and the refused screen at 390 px. The refused Personal target uses the same code but has no case of its own.

An earlier full Node run, made while the browser suite was running, had one failure: an existing examples test saw one provider request instead of two. Shortening the one-second native save limit reproduces the same failure with the baseline server code, so this change is not required for it. Machine load is possible but not proven; 14 parallel runs at the normal limit passed. The limit and that test are unchanged. The manager has this as a separate follow-up.

## Result review

Agent technical review: GO from the independent architect after two rounds of corrections. The first round found that a refused read was retried forever as a connection problem. The second found that a late answer could undo a refusal, and that the confirmation warning could disappear. All are corrected.

Reviewed revision: Daymark `48ab9e3327887dee4036ad1ed0e255efeee60852`.

Verification adequacy: adequate. The reviewer separately ran the read and accept code with delayed answers and refusals in both orders, and checked the warning for pending, saving and rejected confirmations. The focused cases and their negative controls cover the corrections.

## Delivery

Daymark `48ab9e3` is on `main`, and its [hosted checks](https://github.com/rore/keir-demo-app/actions/runs/51807390075) pass. The retained demo runs this revision at the same address. It was stopped while idle and backed up first. The served page files match the tested build. After the restart every table had the same content as the backup, and the settings file was unchanged. Studio was opened there without errors and without sending a request, so the waiting screen itself was checked only with scripted replies.
