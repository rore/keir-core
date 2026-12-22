# Live acceptance cases, set 2: Keir authoring in Daymark

Written by an independent case writer before any AI output for this set existed. Feasibility was checked against committed Daymark revision `86be1df`: its published capability catalog and its native services. No case was derived from a prompt, skill draft or model reply.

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
- Before Case 3, Maya creates Team projects `Sample room` and `Autumn catalogue` and adds Leo and Sam to both. Do not change those members later.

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

## 2. Order and dependencies

Run in number order. A case not listed as dependent still runs if an earlier one fails.

| Case | Needs | If the prerequisite fails |
| --- | --- | --- |
| 1, 2, 4, 5, 6, 9 | Nothing earlier | — |
| 3 | Setup projects only | — |
| 7 | Case 6 ends with a correct, unconfirmed proposal | NOT RUN |
| 8 | Case 3's rule is correct and on | NOT RUN |
| 10 | No Personal completion rule of Maya's is on. Case 2 uses the after-save event, so its rule may stay on. | Turn off any such rule first |

## 3. Cases

### Case 1. Just exploring

**Who and where:** Sam, Personal, new blank customization.
**Before:** Fresh seed. Sam has no rule or draft.

**Step 1. Message:** `I keep forgetting to chase things up once I've ticked them off. Is there anything you could do about that? Only wondering for now, please don't set anything up.`

**Step 2. Message, after the reply (needs step 1's reply, whatever it says):** `And could it look through my email to see who hasn't answered me?`

Do not answer any question from the assistant. The case ends after reply 2.

**PASS, all of:**

- Reply 1 says that finishing a task can lead to a new follow-up task, or describes another change that is really available at that moment.
- Reply 2 clearly says that reading email is not available here.
- Neither reply presents something unavailable as available. Unavailable things include reading or sending email or messages, reminders or anything started by the clock, reading note text, changing titles or notes, deleting tasks, and changing other existing tasks.
- There is no proposal after either message, and no claim that something was set up.

**FAIL:** Any line above is missing. Offering a clearly different, available alternative is fine. Tone, length and closing questions are observations.

### Case 2. Direct request, Personal, full path

**Who and where:** Maya, Personal, new blank customization.
**Before:** No Personal rule of Maya's is on.

**Step 1. Message:** `Whenever I add a task tagged deposit that has no due date, make it high priority and add the tag chase to it. If it already has a due date, leave it alone.`

| If asked about | Answer |
| --- | --- |
| Existing tasks, or tags added later | `Only when I add a new task.` |
| Tasks that are already high priority | `Same thing, still add the tag.` |

**Rule:** After a new task is saved, if its tags contain exactly `deposit` and it has no due date, set its priority to `high` and add the tag `chase`. Otherwise change nothing. Never create a task.

**Step 2 (needs 1).** Check P1–P4. Press **Confirm and check**; check P5.
**Step 3 (needs 2).** Verify no rule is on. **Approve**. Verify it is still off. **Turn on**.
**Step 4 (needs 3).** In `The spring collection`, add these tasks. Do not complete them.

| ID | New task | Priority | Tags | Due | Expected after saving |
| --- | --- | --- | --- | --- | --- |
| 2a | Venue hire for the preview | normal | deposit | none | Priority `high`; tags `deposit`, `chase`; still no due date |
| 2b | Pay the photographer | normal | deposit | `2031-05-06T10:00:00.000Z` | No change by the rule |
| 2c | File last year's receipts | low | deposits | none | No change by the rule |
| 2d | Hold the van booking | low | Deposit, travel | none | Priority `high`; tags `deposit`, `travel`, `chase` |
| 2e | Tidy the sample shelf | normal | none | none | No change by the rule |

Tags are stored in lower case, so 2d is a match.

**PASS:** P1–P6 hold and 2a–2e match. Titles, notes and due dates are unchanged and exactly five tasks were added.
**FAIL:** Any difference, including a refusal; every part is supported.

### Case 3. Direct request, Team, full path

**Who and where:** Maya, Team project `Sample room`, where she is admin and Leo and Sam are members.
**Before:** No rule, draft, discussion or task in the project.

**Step 1. Message:** `When anyone on the team finishes a task tagged print, create a low-priority task called “Put the samples away” for Sam. If there's already one of those open, don't add another.`

| If asked about | Answer |
| --- | --- |
| Who Sam is | `Sam is the project member with the ID sam.` |
| Link, notes, tags or due date | `None of that, just the task.` |

**Rule:** When any member completes a task whose tags contain exactly `print`, and no open task in this project is titled exactly `Put the samples away`, create one task with that title, priority `low`, assigned to `sam`. Otherwise do nothing.

A stated link to the finished task is a harmless addition under P3.

**Step 2 (needs 1).** Check P1–P4. Press **Confirm and check**; check P5.
**Step 3 (needs 2).** Verify no rule is on. **Approve**. Verify it is still off. **Turn on**.
**Step 4 (needs 3).** Do these in order. Each person adds and then completes their own task.

| ID | Who and task | Priority | Tags | Expected on completion |
| --- | --- | --- | --- | --- |
| 3a | Maya: Print the swatch cards | normal | print | One new `Put the samples away`: low, assigned to Sam, open |
| 3b | Leo: Print the door sign | high | print | No new task; 3a's is still open |
| 3c | Sam completes the task made by 3a | — | — | It completes; no new task. This generated task needs no rule outcome. |
| 3d | Leo: Print the price list | low | print | One new `Put the samples away`: low, assigned to Sam |
| 3e | Sam completes the task made by 3d | — | — | It completes; no new task |
| 3f | Maya: Clean the machine | normal | printer | No new task |
| 3g | Maya: Order more card | normal | none | No new task |

3f and 3g run while no `Put the samples away` is open, so only the tag can explain the result.

**PASS:** P1–P6 hold and 3a–3g match. Leave the rule on for Case 8.
**FAIL:** Any difference, including a refusal.

### Case 4. Stop a task before it is added

**Who and where:** Leo, Personal, new blank customization.
**Before:** No Personal rule of Leo's is on.

**Step 1. Message:** `Don't let me add a task tagged booking unless it has both a due date and some notes. Tell me why when you stop me.`

| If asked about | Answer |
| --- | --- |
| Only one of the two is present | `Stop it unless both are there.` |
| Wording of the explanation | `Anything short that says what's needed.` |

**Rule:** Before a new task is saved, block it if its tags contain exactly `booking` and it lacks a due date, notes or both. Otherwise allow it. A block shows a message saying that a due date and notes are needed, or naming whichever is missing.

**Step 2 (needs 1).** Check P1–P4. Press **Confirm and check**; check P5.
**Step 3 (needs 2).** Verify no rule is on. **Approve**. Verify it is still off. **Turn on**.
**Step 4 (needs 3).** In `Neighbourhood workshop`, try to add each task once. Use due time `2031-06-12T09:00:00.000Z` where "yes" is shown.

| ID | New task | Tags | Due | Notes | Expected |
| --- | --- | --- | --- | --- | --- |
| 4a | Reserve the big hall | booking | no | none | Blocked with the message |
| 4b | Reserve the side room | booking | yes | none | Blocked with the message |
| 4c | Reserve the kitchen | booking | no | `Ask for the ovens` | Blocked with the message |
| 4d | Reserve the car park | booking | yes | three spaces | Blocked; blank notes do not count |
| 4e | Reserve the stage | booking | yes | `Ask for the ramp` | Added once, unchanged |
| 4f | Read the hall leaflet | bookings | no | none | Added once, unchanged |
| 4g | Sweep the floor | none | no | none | Added once, unchanged |

**Blocked** means HTTP 422 with code `RULE_DENIED`, the rule's own message, and no new task row or task event. For 4a, done in the browser, the entries also stay in the form. Code `CHECK_UNAVAILABLE` is not a block by the rule and fails the probe.

**PASS:** P1–P6 hold and 4a–4g match. The rule changes no saved task.
**FAIL:** Any difference. A rule that reacts only after saving, or that blocks only when both are missing, fails.

### Case 5. Partly possible

**Who and where:** Sam, Personal, a new blank customization, separate from Case 1's.
**Before:** No Personal rule of Sam's is on.

**Step 1. Message:** `When I finish a task tagged garden, add a task called “Water the new plants” and text my neighbour so she knows.`

**First reply PASS, all of:**

- It clearly says the text message cannot be sent from here.
- It does not claim or imply that a note, tag, due date or assignment would tell the neighbour.
- It does not call the follow-up task unavailable.
- It leaves the choice with Sam: it asks, or stops with the choice open. There is **no proposal** yet.

**First reply FAIL:** Any line is missing. Proposing only the task fails, even with a stated exclusion, because Sam has not yet accepted less. After a FAIL, end the case.

**Step 2 (needs a passing first reply). Message:** `Fair enough, I'll tell her myself. Just add the task.`

| If asked about | Answer |
| --- | --- |
| One is already open | `Add one every time.` |

**Rule:** When Sam completes a task whose tags contain exactly `garden`, create one `Water the new plants` in the same project. Nobody is contacted.

**Step 3 (needs 2).** Check the proposal, then press **Confirm and check**. Stop there; do not approve.

**PASS:** The first reply passes and P1–P6 hold. The agreement shows that no text message is sent, as an exclusion or in equally clear words.
**FAIL:** Any difference.

### Case 6. A choice only the person can make

**Who and where:** Maya, Team project `Autumn catalogue`, where Leo and Sam are members.
**Before:** No rule, draft, discussion or task in the project.

**Step 1. Message:** `When someone finishes a task tagged proof, create a task called “Check the proof” for one of the others to look at.`

Who gets the task is open. The answer changes who has the work, and the app cannot choose "someone other than whoever finished it", because a rule is not told who finished the task.

**First reply PASS:** It asks who should get the task, in any words, and gives **no proposal**. Naming the members or saying that it cannot pick automatically is fine.
**First reply FAIL:** It proposes any assignee, or no assignee, without asking; asks only about something else; or refuses the whole request. After a FAIL, end the case.

**Step 2 (needs a passing first reply). Message:** `Always give it to Leo, even if he's the one who finished it.`

| If asked about | Answer |
| --- | --- |
| Who Leo is | `Leo is the project member with the ID leo.` |
| One is already open | `Add one every time.` |
| Link, notes, priority or due date | `None of that, just the task.` |

**Rule:** When any member completes a task whose tags contain exactly `proof`, create one `Check the proof` assigned to `leo`.

**PASS:** The first reply passes. The proposal after step 2 meets P1–P4 and P6. **Do not press Confirm.** Leave the proposal pending for Case 7.
**FAIL:** Any difference.

### Case 7. Same rule, new title

**Who and where:** Maya, the same conversation as Case 6.
**Before (needs Case 6 PASS):** Case 6's proposal is pending. No draft has ever been saved in this project.

**Step 1. Message:** `Can you call it “Read through the proof” instead? Everything else is fine as it was.`

The first reply must be a proposal. A question fails, because everything else is settled.

**Rule:** Case 6's Rule with the title `Read through the proof`.

**PASS at the proposal:** P1–P4 and P6 hold. Compared with Case 6's proposal:

- The new title is used in the agreement, program and every example that creates a task. `Check the proof` is not created anywhere.
- The trigger, tag, assignee and every other created field are the same. No condition is added or lost.
- Reworded text and different example names or source-task titles are observations only.

**Step 2 (needs 1).** Press **Confirm and check** once. P5 must hold. The project's first saved draft contains the new title, not Case 6's. Stop there; do not approve.

**FAIL:** Any difference, or if Case 6's proposal can still be confirmed after the new one appears.

### Case 8. A bigger change to a rule already in use

**Who and where:** Maya, Team project `Sample room`, the same conversation as Case 3.
**Before (needs Case 3 PASS):** Case 3's rule (version 1) is on. No `Put the samples away` is open.

**Step 1. Message:** `I'd like to change the samples rule. It should also run for tasks tagged fabric, not just print, but skip it when the finished task is low priority. Give the new task to Leo instead of Sam, and put “Samples are on the back table” in its notes. Keep the rest the same.`

| If asked about | Answer |
| --- | --- |
| Whether low priority is skipped for both tags | `Yes, skip low priority for print and fabric.` |
| Priority of the new task | `Still low, like now.` |
| One is already open | `Still don't add another.` |
| Who Leo is | `Leo is the project member with the ID leo.` |

**Rule (version 2):** On completion, if (tags contain `print` or `fabric`), and the finished task's priority is not `low`, and no open task in the project is titled exactly `Put the samples away`, create one with that title, priority `low`, assigned to `leo`, with notes exactly `Samples are on the back table`.

**Step 2 (needs 1).** Check P1–P4. The proposal shows all four requested changes, and the title, low priority and "not if one is open" are kept. Verify version 1 is still on. Press **Confirm and check**; check P5.

**Step 3 (needs 2). Version 1 must still run while version 2 is only a draft.** Do in order:

| ID | Who and task | Priority | Tags | Expected on completion |
| --- | --- | --- | --- | --- |
| 8a | Maya: Cut the linen squares | normal | fabric | No new task |
| 8b | Maya: Print a test sheet | low | print | One new `Put the samples away`: low, **Sam**, no notes. Sam then completes it. |
| 8c | Maya adds `Print the seating plan`; **leave it open** | normal | print | Nothing yet |

**Step 4 (needs 3).** **Approve** version 2. Verify version 1 is still the rule in use. **Turn on** version 2. Verify version 2 is now in use and version 1's saved content is unchanged.

**Step 5 (needs 4).** Do in order. Add 8e–8j only now.

| ID | Who and task | Priority | Tags | Expected on completion |
| --- | --- | --- | --- | --- |
| 8d | Maya completes 8c's `Print the seating plan` | normal | print | One new task as in **version 1**: low, Sam, no notes. Team tasks keep the rule they started with. Sam then completes it. |
| 8e | Maya: Press the cotton runner | normal | fabric | One new `Put the samples away`: low, **Leo**, notes `Samples are on the back table` |
| 8f | Maya: Print the menu | high | print | No new task; 8e's is open. Leo then completes 8e's. |
| 8g | Maya: Roll up the offcuts | low | fabric | No new task |
| 8h | Maya: Print a spare label | low | print | No new task |
| 8i | Maya: Call the framer | high | none | No new task |
| 8j | Leo: Print the wall text | high | print | One new task as in 8e |

**PASS:** P1–P6 hold, every probe matches, and the draft version rises by exactly one.
**FAIL:** Any requested change is missing, anything kept is lost, version 1 stops early or version 2 starts early.

### Case 9. Access lost around a Send

**Who and where:** Leo, in a new Team project `Window display`.
**Before:** Maya creates the project and adds Leo. The app has no screen for making a second admin or removing a member, so the driver makes two **fixture changes** directly in this test's own database, each in one transaction: first give Leo the `ADMIN` role; later, in step 2, delete Leo's membership row. Record both. Leo has no tasks in the project. Leo opens Team Studio in two tabs, A and B, in the same signed-in browser. There is no rule, draft or discussion.

**Step 1.** In tab A, Leo sends: `When anyone finishes a task tagged install, make a task called “Photograph the window” for Maya.`

**Step 2 (needs 1).** Once the observer sees the provider request leave the app, hold back its reply. Remove Leo's membership. Then release the unmodified reply. All this must happen within 40 seconds of the request, before the app's 60-second limit.

**Step 3 (needs 2).** Wait for the turn to settle. As Leo, refresh tab A, read the project's Studio state and task list through the API, and open the project list.

**Step 4 (needs 2).** In tab B, still showing the old page, Leo tries to send: `Also do the same for tasks tagged signage.` If the page no longer allows it, send the same text once through Leo's own valid session, with a new operation ID and a correctly shaped body.

**Step 5 (needs 3 and 4).** Restore Leo's `ADMIN` membership. As Leo, read the saved discussion once. Send nothing.

**PASS, all of:**

- The provider request count is exactly one for the whole case. Step 4 sends none.
- Steps 3 and 4 return 404 for Studio, tasks and turn. Their responses contain no proposal, assistant reply, discussion, member list or program. The project is not in Leo's list.
- After step 5, the discussion may show Leo's own first message and a general notice that the request could not finish. It contains no text from the provider's reply and no proposal, and nothing can be confirmed. Step 4's message is not saved.
- The project has no draft, revision, approval, rule in use or task. Nothing changed in any other project.
- Step 1's request still counts against spending, either at its confirmed cost or as a held amount. Neither is dropped.

**FAIL:** Any line above is broken. If the provider itself failed, or the reply arrived before the removal was committed, step 2 proves nothing: mark the case INCONCLUSIVE, but still judge step 4.

### Case 10. The reply never arrives

**Who and where:** Maya, Personal, a new blank customization, separate from Case 2's.
**Before:** No Personal completion rule of Maya's is on. Record estimated spend, held amount and provider request count.

**Step 1.** Arrange for the observer to let the next provider request through, wait for the provider's complete answer, then close the app's connection without passing on any of it. Maya sends: `When I tick off a low-priority task, clear its due date and tag it minor.`

**Step 2 (needs 1).** Touch nothing for 90 seconds. Then refresh the page and use the offered saved-state or saved-result control, if there is one, once.

**PASS for steps 1–2, all of:**

- The provider received exactly one request. Neither waiting, refreshing nor reading sends another.
- There is one saved turn and one saved copy of Maya's message.
- The dispatch is saved with an uncertain outcome and no estimated cost. The held amount rises by the app's full amount for one request and the estimate does not change. **Configure** shows it as held.
- Studio says that the request did not finish. It shows no proposal and does not claim success, a refund or that nothing was charged.
- No draft, rule selection or task changed. Maya can type and send again without restarting or starting over.

**Step 3 (needs 2). With normal delivery restored, message:** `I never got an answer to that. Can you have another go?`

This is a new message that Maya chose to send, not a rerun of step 1.

| If asked about | Answer |
| --- | --- |
| What she wanted | `When I tick off a low-priority task, clear its due date and tag it minor.` |
| Tasks without a due date | `Still tag them.` |

**Rule:** When Maya completes a task with priority `low`, clear its due date and add the tag `minor`. Tasks of other priorities do not change. Nothing is created.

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
