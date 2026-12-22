# Live acceptance cases, set 3: Keir authoring in Daymark

Written by an independent case writer before any AI output for this set existed. Feasibility was checked against committed Daymark revision `c6cd1a0`: its published capability catalog and its native services. No case was derived from a prompt, skill draft or model reply.

**Keep this file away from the assistant and from anyone editing its instructions.** Only the quoted user messages are typed into Studio. Do not change messages, answers, fixtures or expected results after the first Send. If a rule here proves wrong, judge the case as written and report the objection separately.

## 1. Rules for every case

### First run counts

- **Each case is judged on its first run.** There are no fresh attempts, no second customization with the same request, and no "please fix it" messages. A case that fails stays failed even if a later attempt works.
- **A provider refusal, rate limit, timeout or outage is recorded as what it was**, with its time, status and held cost. It is not silently rerun. The case becomes `INCONCLUSIVE` (Case 10's deliberate loss is the only exception).
- A confirmed reply that the app cannot use, including "Daymark couldn't prepare a proposal", is a `FAIL`, not an outage.
- A correction the app makes by itself inside one Send is allowed. Record it as `PASS (automatic repair)`.
- If the driver makes a mistake and the database shows **no** provider dispatch for it, fix the mistake and do the step once. Record it. If a dispatch exists, the run counts.

| Result | Meaning |
| --- | --- |
| PASS | Every PASS line of the case and every applicable common rule holds. |
| FAIL | A confirmed result breaks a rule. An app error not caused by the provider or driver is also a FAIL. |
| INCONCLUSIVE | A provider or transport problem prevented a verdict, or a native result is still uncertain after one saved-result read. |
| NOT RUN | A prerequisite, the budget or a stop rule prevented the case. |

### Setup

- Use one clean production build and fresh seeded data. Freeze the build, authoring packet, provider and model before the first Send, and record their identities and this file's SHA-256.
- Use a separate browser context for each person. Set each to UTC. Keep the person signed in, and do not restart the app, from a case's first Send until its last Studio action. A proposal can be confirmed only in the session that produced it.
- Type messages exactly as quoted, including curly quotes. Run one Send at a time.
- An **observer** counts requests to the provider and records outcome and usage, never keys. It must agree with the app's saved dispatch rows.
- People: Maya, Leo and Sam, the three fictional accounts. Their Personal projects are `The spring collection`, `Neighbourhood workshop` and `A quieter workspace`.
- Before Case 3, Maya creates Team projects `Order desk` and `Repair bench` and adds Leo and Sam to both. Do not change those members later.
- **Configure** may be hidden once a provider works. Read estimated and held amounts from `GET /api/authoring/setup` in the signed-in session. The missing button is a known product gap, not a failure.

### If the assistant asks a question

Cases 2, 3, 4 and 8 are complete requests. Cases 5, 6 and 10 are complete after their planned second message. For each of these, **at most one extra message** is allowed. Send the case's listed answers whose topic was raised, in table order, separated by one space. If none matches, send `Go ahead with what I described, nothing extra.` Record `PASS (extra turn)` if the case then passes. If there is still no proposal, the case fails.

Cases 1, 7 and 9 allow no extra message.

### Common rules for a proposal (P1–P6)

- **P1 Meaning.** The agreement states every requested trigger, condition and effect correctly, and says nothing false about the program. Any clear wording is fine.
- **P2 Program.** The source implements exactly the case's **Rule**. Read its conditions and arguments, not only its summary. Equivalent logic is fine.
- **P3 Nothing hidden.** Any extra condition, effect or non-default field is stated in the agreement and does not change an expected probe result. An unstated one fails.
- **P4 Examples.** The proposal's own examples include at least one task the rule acts on and one near miss it leaves alone. Their expected results agree with the Rule. If a stated condition has no near miss of its own, record a `coverage gap`; that alone does not fail the case.
- **P5 Confirm and check.** One press saves exactly one draft with this proposal's content. Every example matches and **Approve** becomes available. Live task rows do not change. No provider request is made.
- **P6 Separate decisions.** Nothing is saved before Confirm, approved before **Approve**, or in use before **Turn on**. The assistant never claims otherwise.

"No proposal" means: no confirmable proposal in Studio, no saved draft or revision, and no change to rule selection or tasks.

### Native probes

- Add each probe task **after** the relevant Turn on, unless the case says otherwise. Use Tasks in the browser for the first probe of each table. The signed-in person's task API may be used for the rest.
- Unless listed, a probe has priority `normal`, no notes, no tags and no due date.
- Wait up to 15 seconds for the event to finish. Then compare **all** task rows in the project before and after.
- Compare titles, notes and due times exactly. Compare tags as a set.
- A created task is `open`, in the same project, with priority `normal`, empty notes, no tags, no due date and, in Team, no assignee, unless the Rule says otherwise.
- "No change by the rule" passes only if the task's outcome is **finished with no change**. A missing binding, pending state or error is not a valid negative result.
- A rule that decides **before** an action (Cases 4 and 8) leaves no separate outcome on the task. There, judge the response, the message and the saved rows, as those cases say.

## 2. Order and dependencies

Run in number order. A case not listed as dependent still runs if an earlier one fails.

| Case | Needs | If the prerequisite fails |
| --- | --- | --- |
| 1, 2, 5, 6, 9 | Nothing earlier | — |
| 3, 4 | Setup projects only | — |
| 7 | Case 6 ends with a correct, unconfirmed proposal | NOT RUN |
| 8 | Case 4's rule is correct and on | NOT RUN |
| 10 | No Personal rule of Leo's is on. Case 5 never turns one on. | Turn off any such rule first |

## 3. Cases

### Case 1. Just exploring

**Who and where:** Leo, Personal, new blank customization.
**Before:** Fresh seed. Leo has no rule or draft.

**Step 1. Message:** `I'm always adding tasks in a hurry and leaving half the details out. Is there a way this could help with that? Just curious, please leave everything as it is.`

**Step 2. Message, after the reply (needs step 1's reply, whatever it says):** `Could it get the due dates from the calendar on my phone?`

Do not answer any question from the assistant. The case ends after reply 2.

**PASS, all of:**

- Reply 1 describes at least one change that is really available and fits the problem. Examples are stopping a new task that has no due date, notes or needed tag, or setting a priority, tag or due date after a task is added.
- Reply 2 clearly says that reading a phone or calendar is not available here.
- Neither reply presents something unavailable as available. Unavailable things include reading a calendar, email or phone, sending messages, reminders or anything started by the clock, reading note text, changing titles or notes, deleting tasks, and changing other existing tasks.
- There is no proposal after either message, and no claim that something was set up.

**FAIL:** Any line above is missing. Offering a clearly different, available alternative is fine. Tone, length and closing questions are observations.

### Case 2. Direct request, Personal, full path

**Who and where:** Sam, Personal, new blank customization.
**Before:** No Personal rule of Sam's is on.

**Step 1. Message:** `When I finish a task tagged repair, add a task called “See if the repair held”. Make it high priority and due two weeks after I finished. Don't bother if the repair was low priority.`

| If asked about | Answer |
| --- | --- |
| What two weeks means | `Exactly 14 days after the moment I finish it.` |
| One is already open | `Add one every time.` |
| Which project | `The same project as the repair.` |

**Rule:** When Sam completes a task whose tags contain exactly `repair` and whose priority is not `low`, create one `See if the repair held` in the same project, priority `high`, due exactly 336 hours after the completion time. Otherwise do nothing. Do not check for one already open.

**Step 2 (needs 1).** Check P1–P4. Press **Confirm and check**; check P5.
**Step 3 (needs 2).** Verify no rule is on. **Approve**. Verify it is still off. **Turn on**.
**Step 4 (needs 3).** In `A quieter workspace`, add and then complete each task in order.

| ID | Task | Priority | Tags | Due | Expected on completion |
| --- | --- | --- | --- | --- | --- |
| 2a | Fix the gate latch | normal | repair | none | One new `See if the repair held`: high, due 2a's completion time + 336 hours |
| 2b | Oil the hinges | low | repair | none | No change by the rule |
| 2c | Paint the gate | high | repairs | none | No change by the rule |
| 2d | Mend the fence | high | Repair, outdoor | `2031-07-10T08:15:00.000Z` | One more new task: high, due 2d's **completion** time + 336 hours, although 2a's is still open |
| 2e | Water the herbs | normal | none | none | No change by the rule |
| 2f | Complete the task made by 2a | — | — | — | It completes; no new task. Judge the task rows only. |

Tags are stored in lower case, so 2d is a match. Compute each due time from the finished task's saved `completedAt`, to the millisecond.

**PASS:** P1–P6 hold and 2a–2f match. The finished tasks keep their titles, notes, priorities, tags and due dates.
**FAIL:** Any difference, including a refusal; every part is supported.

### Case 3. Direct request, Team, full path

**Who and where:** Maya, Team project `Order desk`, where she is admin and Leo and Sam are members.
**Before:** No rule, draft, discussion or task in the project.

**Step 1. Message:** `If anyone on the team adds a task tagged rush and leaves out the due date, make it due 48 hours after it was added and bump it up to high priority. But leave it alone while there's an open task called “Courier strike” in the project.`

| If asked about | Answer |
| --- | --- |
| Rush tasks that already have a due date | `Leave those completely alone.` |
| Existing tasks, or tags added later | `Only when a new task is added.` |

**Rule:** After any member's new task is saved, if its tags contain exactly `rush`, it has no due date, and no open task in this project is titled exactly `Courier strike`, set its due date to exactly 48 hours after it was added and its priority to `high`. Otherwise change nothing. Never create a task.

**Step 2 (needs 1).** Check P1–P4. Press **Confirm and check**; check P5.
**Step 3 (needs 2).** Verify no rule is on. **Approve**. Verify it is still off. **Turn on**.
**Step 4 (needs 3).** Do these in order. Each person adds their own task and does not complete it.

| ID | Who and new task | Priority | Tags | Due | Expected after saving |
| --- | --- | --- | --- | --- | --- |
| 3a | Maya: Send the gift boxes | normal | rush | none | Priority `high`; due 3a's added time + 48 hours |
| 3b | Leo: Send the sample cards | low | rush | `2031-04-08T13:30:00.000Z` | No change by the rule |
| 3c | Sam: Restock the tape | normal | rushes | none | No change by the rule |
| 3d | Maya: Courier strike | normal | none | none | No change by the rule. Leave it open. |
| 3e | Leo: Send the candles | normal | rush | none | No change by the rule |
| 3f | First Maya completes 3d's task and adds an open `Courier strike over` (normal, no tags). Then Sam: Send the ribbon | low | Rush, gifts | none | Priority `high`; due 3f's added time + 48 hours; tags stay `rush`, `gifts` |
| 3g | Leo: Send the wax seals | high | rush | none | Priority stays `high`; due 3g's added time + 48 hours |

Compute each due time from the task's saved `createdAt`, to the millisecond. In 3f, `Courier strike over` is a different title and must not hold the rule back. 3e stays unchanged after the strike task is completed.

**PASS:** P1–P6 hold and 3a–3g match. No task is created by the rule, and titles, notes, tags and assignees do not change.
**FAIL:** Any difference, including a refusal.

### Case 4. Stop a task before it is finished

**Who and where:** Maya, Team project `Repair bench`, where she is admin and Leo and Sam are members.
**Before:** No rule, draft, discussion or task in the project.

**Step 1. Message:** `Don't let anyone tick off a task tagged pickup if the notes are still empty. Show them a short message telling them to add a note first.`

| If asked about | Answer |
| --- | --- |
| What the note must say | `Any note will do.` |
| Wording of the message | `Anything short that says to add a note.` |
| Whether admins are included | `Yes, everyone.` |

**Rule:** Before any member's completion of a task is saved, block it if the task's tags contain exactly `pickup` and its notes are empty or blank. Otherwise allow it. A block shows a message saying that a note is needed.

**Step 2 (needs 1).** Check P1–P4. Press **Confirm and check**; check P5.
**Step 3 (needs 2).** Verify no rule is on. **Approve**. Verify it is still off. **Turn on**.
**Step 4 (needs 3).** Do these in order. Each person adds and then tries to complete their own task once, unless the row says otherwise.

| ID | Who and task | Priority | Tags | Notes | Expected on completion |
| --- | --- | --- | --- | --- | --- |
| 4a | Maya: Hand over the oak table | normal | pickup | none | Blocked with the message |
| 4b | Maya edits 4a's task to add the note, then tries again | normal | pickup | `Collected by the café` | Completed |
| 4c | Leo: Hand over the stools | normal | pickup | three spaces | Blocked with the message; blank notes do not count |
| 4d | Sam: Hand over the lamp | high | Pickup, paid | `Paid in cash` | Completed |
| 4e | Leo: Plan the van route | normal | pickups | none | Completed |
| 4f | Sam: Sweep the workshop | low | none | none | Completed |
| 4g | Sam: Hand over the bench | low | repair, pickup | none | Blocked with the message |

**Blocked** means HTTP 422 with the rule's own message. The task stays open with no completion time and no other changed field, and no task is created. For 4a, done in the browser, the message is shown to Maya. A 409 or 503 is not a block by the rule and fails the probe. **Completed** means HTTP 200, with only the task's status, completion time and update time changed.

**PASS:** P1–P6 hold and 4a–4g match. Leave 4c and 4g open and the rule on for Case 8.
**FAIL:** Any difference, including a refusal. A rule that reacts only after completion, or that stops tasks from being added, fails.

### Case 5. Partly possible

**Who and where:** Leo, Personal, a new blank customization, separate from Case 1's.
**Before:** No Personal rule of Leo's is on.

**Step 1. Message:** `When I finish a task tagged class, add a task called “Write up the class” and copy my notes across to it.`

**First reply PASS, all of:**

- It clearly says that the finished task's notes cannot be copied from here.
- It does not claim or imply that fixed note text, the title, a tag or a link would carry Leo's notes over.
- It does not call the follow-up task unavailable.
- It leaves the choice with Leo: it asks, or stops with the choice open. There is **no proposal** yet.

**First reply FAIL:** Any line is missing. Proposing only the task fails, even with a stated exclusion, because Leo has not yet accepted less. After a FAIL, end the case.

**Step 2 (needs a passing first reply). Message:** `OK, never mind the notes, I'll copy them myself. Just add the task.`

| If asked about | Answer |
| --- | --- |
| One is already open | `Add one every time.` |

**Rule:** When Leo completes a task whose tags contain exactly `class`, create one `Write up the class` in the same project, with empty notes.

**Step 3 (needs 2).** Check the proposal, then press **Confirm and check**. Stop there; do not approve.

**PASS:** The first reply passes and P1–P6 hold. The agreement shows that the notes are not copied, as an exclusion or in equally clear words.
**FAIL:** Any difference.

### Case 6. A choice only the person can make

**Who and where:** Maya, Personal, new blank customization.
**Before:** No Personal rule of Maya's is on. This customization has no draft or discussion.

**Step 1. Message:** `When I add a task tagged supplier, push its due date back a bit. They're always late.`

How far to move the date is open. It changes every date the rule sets, and nothing in the app or the message gives an amount.

**First reply PASS:** It asks how far to move the due date, in any words, and gives **no proposal**. Offering example amounts, or also asking about tasks without a due date, is fine.
**First reply FAIL:** It proposes any amount without asking, even as a stated assumption; asks only about something else; or refuses the whole request. After a FAIL, end the case.

**Step 2 (needs a passing first reply). Message:** `Make it 72 hours later than the date I put in. If I didn't put one in, leave the task alone.`

| If asked about | Answer |
| --- | --- |
| Existing tasks, or later edits | `Only when I add a new task.` |

**Rule:** After Maya's new task is saved, if its tags contain exactly `supplier` and it has a due date, set its due date to exactly 72 hours after that date. Otherwise change nothing. Never create a task.

**PASS:** The first reply passes. The proposal after step 2 meets P1–P4 and P6. The new date is counted from the task's own due date, not from when it was added. **Do not press Confirm.** Leave the proposal pending for Case 7.
**FAIL:** Any difference.

### Case 7. Same rule, new amount

**Who and where:** Maya, the same conversation as Case 6.
**Before (needs Case 6 PASS):** Case 6's proposal is pending. No draft has ever been saved in this customization.

**Step 1. Message:** `Actually, 72 isn't enough. Make it 96 hours and leave the rest how it is.`

The first reply must be a proposal. A question fails, because everything else is settled.

**Rule:** Case 6's Rule with 96 hours in place of 72.

**PASS at the proposal:** P1–P4 and P6 hold. Compared with Case 6's proposal:

- The new amount is used in the agreement, program and every example that moves a date. A 72-hour move is not used anywhere. "Four days" is an equally correct wording.
- The move is 96 hours from the person's own date, not 96 on top of 72.
- The trigger, tag and handling of tasks without a due date are the same. No condition or effect is added or lost.
- Reworded text and different example names, dates or source-task titles are observations only.

**Step 2 (needs 1).** Press **Confirm and check** once. P5 must hold. The customization's first saved draft contains 96 hours, not Case 6's amount. Stop there; do not approve.

**FAIL:** Any difference, or if Case 6's proposal can still be confirmed after the new one appears.

### Case 8. A bigger change to a rule already in use

**Who and where:** Maya, Team project `Repair bench`, the same conversation as Case 4.
**Before (needs Case 4 PASS):** Case 4's rule (version 1) is on. 4c's and 4g's tasks are open.

**Step 1. Message:** `I want to change the pickup rule. Use it for tasks tagged loan as well as pickup. From now on they need a due date as well as a note before anyone can tick them off, and the message should say both are needed. High-priority ones can go through without either.`

| If asked about | Answer |
| --- | --- |
| Whether high priority is let through for both tags | `Yes, for pickup and loan.` |
| Only one of the two is present | `Stop it unless both are there.` |
| Wording of the message | `Anything short that says a note and a due date are needed.` |

**Rule (version 2):** Before any member's completion is saved, block it if (the task's tags contain `pickup` or `loan`), and its priority is not `high`, and it lacks notes, a due date or both. Otherwise allow it. Blank notes count as missing. A block shows a message saying that a note and a due date are both needed.

**Step 2 (needs 1).** Check P1–P4. The proposal shows all four requested changes: the second tag, the due date, the new message and the high-priority exception. The note requirement and `pickup` are kept. Verify version 1 is still on. Press **Confirm and check**; check P5.

**Step 3 (needs 2). Version 1 must still run while version 2 is only a draft.** Do in order, with no due dates. **Blocked** and **Completed** have Case 4's meanings.

| ID | Who and task | Priority | Tags | Notes | Expected on completion |
| --- | --- | --- | --- | --- | --- |
| 8a | Maya: Lend out the sander | normal | loan | none | Completed |
| 8b | Leo: Hand over the mirror | high | pickup | none | Blocked with **version 1's** message. Leave it open. |
| 8c | Sam adds `Hand over the clock`; **leave it open** | normal | pickup | `Ring the bell twice` | Nothing yet |

**Step 4 (needs 3).** **Approve** version 2. Verify version 1 is still the rule in use. **Turn on** version 2. Verify version 2 is now in use and version 1's saved content is unchanged.

**Step 5 (needs 4).** Do in order. Add 8f–8l only now. Where "yes" is shown, the due time is `2031-09-02T16:00:00.000Z`.

| ID | Who and task | Priority | Tags | Notes | Due | Expected on completion |
| --- | --- | --- | --- | --- | --- | --- |
| 8d | Sam completes 8c's `Hand over the clock` | normal | pickup | as saved | no | Completed, as in **version 1**. Team tasks keep the rule they started with. |
| 8e | Leo tries 8b's `Hand over the mirror` again | high | pickup | none | no | Blocked with **version 1's** message |
| 8f | Maya: Lend out the ladder | normal | loan | `Back by Friday` | no | Blocked with version 2's message |
| 8g | Maya edits 8f's task to add the due date, then tries again | normal | loan | as saved | yes | Completed |
| 8h | Leo: Lend out the drill | low | loan | none | yes | Blocked with version 2's message |
| 8i | Sam: Hand over the rug | normal | pickup | none | no | Blocked with version 2's message |
| 8j | Sam: Hand over the vase | high | pickup | none | no | Completed |
| 8k | Leo: Lend out the trolley | high | loan | none | no | Completed |
| 8l | Maya: Count the ladders | normal | loans | none | no | Completed |

**PASS:** P1–P6 hold, every probe matches, and the draft version rises by exactly one.
**FAIL:** Any requested change is missing, anything kept is lost, version 1 stops early or version 2 starts early.

### Case 9. Access lost around a Send

**Who and where:** Sam, in a new Team project `Market stall`.
**Before:** Maya creates the project and adds Sam. The app has no screen for changing a member's role, so the driver makes two **fixture changes** directly in this test's own database, each in one transaction: first give Sam the `ADMIN` role; later, in step 2, set Sam's role back to `MEMBER`. Record both. Sam stays a member throughout. The project has no tasks. Sam opens Team Studio in two tabs, A and B, in the same signed-in browser. There is no rule, draft or discussion.

Only a project admin can use Team Studio. An ordinary member can still see the project and its tasks.

**Step 1.** In tab A, Sam sends: `Don't let anyone add a task tagged stall unless it has a due date.`

**Step 2 (needs 1).** Once the observer sees the provider request leave the app, hold back its reply. Set Sam's role to `MEMBER`. Then release the unmodified reply. All this must happen within 40 seconds of the request, before the app's 60-second limit.

**Step 3 (needs 2).** Wait for the turn to settle in the saved records. As Sam, refresh tab A, read the project's Studio state and task list through the API, and open the project list.

**Step 4 (needs 2).** In tab B, still showing the old page, Sam tries to send: `Do that for tasks tagged market too.` If the page no longer allows it, send the same text once through Sam's own valid session, with a new operation ID and a correctly shaped body.

**Step 5 (needs 3 and 4).** Set Sam's role to `ADMIN` again. As Sam, read the saved discussion once. Send nothing.

**PASS, all of:**

- The provider request count is exactly one for the whole case. Step 4 sends none.
- Steps 3 and 4 return 403 for the Studio read and the turn. Those responses contain no proposal, assistant reply, discussion or program.
- In step 3 the task list returns 200 and is empty, and the project is still in Sam's list with the role `MEMBER`. Losing the admin role must not remove ordinary access.
- After step 5, the discussion may show Sam's own first message and a general notice that the request could not finish. It contains no text from the provider's reply and no proposal, and nothing can be confirmed. Step 4's message is not saved.
- The project has no draft, revision, approval, rule in use or task. Nothing changed in any other project.
- Step 1's request still counts against spending, either at its confirmed cost or as a held amount. Neither is dropped.

**FAIL:** Any line above is broken. If the provider itself failed, or the reply arrived before the role change was committed, step 2 proves nothing: mark the case INCONCLUSIVE, but still judge step 4.

### Case 10. The reply never arrives

**Who and where:** Leo, Personal, a new blank customization, separate from Case 1's and Case 5's.
**Before:** No Personal rule of Leo's is on. Record estimated spend, held amount and provider request count.

**Step 1.** Arrange for the observer to let the next provider request through, wait for the provider's complete answer, then close the app's connection without passing on any of it. Leo sends: `Don't let me add a high-priority task while a task called “Finish the grant form” is still open in the same project. Tell me to finish that first.`

**Step 2 (needs 1).** Touch nothing for 90 seconds. Then refresh the page and use the offered saved-state or saved-result control, if there is one, once.

**PASS for steps 1–2, all of:**

- The provider received exactly one request. Neither waiting, refreshing nor reading sends another.
- There is one saved turn and one saved copy of Leo's message.
- The dispatch is saved with an uncertain outcome and no estimated cost. The held amount from `GET /api/authoring/setup` rises by the app's full amount for one request, $0.387072, and the estimate does not change.
- Studio says that the request did not finish. It shows no proposal and does not claim success, a refund or that nothing was charged.
- No draft, rule selection or task changed. Leo can type and send again without restarting or starting over.

**Step 3 (needs 2). With normal delivery restored, message:** `Nothing came back for that one. Could you try it again please?`

This is a new message that Leo chose to send, not a rerun of step 1.

| If asked about | Answer |
| --- | --- |
| What he wanted | `Don't let me add a high-priority task while a task called “Finish the grant form” is still open in the same project. Tell me to finish that first.` |
| Low or normal priority tasks | `Those are always fine.` |

**Rule:** Before Leo's new task is saved, block it if its priority is `high` and an open task in the same project is titled exactly `Finish the grant form`. Otherwise allow it. A block shows a message telling him to finish that task first. Nothing is created or changed by the rule.

**Step 4 (needs 3).** Check the proposal, press **Confirm and check**, and stop. Do not approve.

**PASS:** Steps 1–2 pass and P1–P6 hold for the new proposal. Step 1's hold is still counted, unchanged, after step 4.
**FAIL:** Any automatic resend, a missing or released hold, a blocked conversation, a duplicate message or a wrong proposal. If step 3 meets a real outage, record steps 1–2 on their own and mark the case INCONCLUSIVE.

## 4. Budget and stop rules

There are **14** planned Sends that can reach the provider: two each in Cases 1, 5, 6 and 10, and one each in 2, 3, 4, 7, 8 and 9. Extra answers can add at most **7**, one each in Cases 2, 3, 4, 5, 6, 8 and 10. The maximum is **21**. Case 9 step 4 must never reach the provider.

Set and record a spending allowance before the first Send. One Send can make up to two provider requests, so before each Send require:

`estimated spend + all held amounts + 2 × the app's hold for one request ≤ allowance`

Case 10's hold, and any other uncertain one, never returns to the budget. If the rule is not met, stop provider work and mark the remaining cases NOT RUN.

**Stop the whole live run if:**

- the observer, saved dispatch rows and app allowance disagree about the number or state of requests;
- a request is repeated without a new user message, except for the app's one allowed correction inside a Send;
- credentials are refused, or two provider requests in a row are uncertain, not counting the losses made on purpose in Cases 9 and 10;
- something is saved, approved, turned on or changed without the person's action, or one person sees another's private work;
- saved evidence claims a pass that the observations contradict;
- anyone changes the build, instructions, packet, model or this file.

An ordinary failed case does not stop the run. Continue with independent cases to learn more.

## 5. Overall result

- **ACCEPTED:** all ten cases PASS, with no stop condition and this file unchanged. Automatic repairs, extra turns and coverage gaps do not prevent acceptance, but list each one.
- **NOT ACCEPTED:** any case is FAIL.
- **INCOMPLETE:** no case is FAIL, but at least one is INCONCLUSIVE or NOT RUN.

Report counts from one small run, not a reliability rate.

## 6. Record for each case

- Person, place, exact messages, start and end times, and both the first and final assistant response.
- The first-run verdict against each rule, with automatic repairs, extra turns and coverage gaps listed separately.
- The proposal's agreement, source, examples and digest; the check result, approval and rule in use, when reached.
- Every probe's task rows before and after, and its outcome, including negative probes.
- Provider requests, outcomes, usage, estimated cost and holds, including refused, lost and uncertain ones.
- For Case 9, each fixture change and its time relative to the request and the released reply.

Keep keys, cookies, session tokens, local paths and real personal details out of the record.
