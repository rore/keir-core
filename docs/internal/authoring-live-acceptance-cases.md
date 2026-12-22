# Live acceptance cases: Keir authoring in Daymark

Fixed by an independent reviewer before any live model output existed. Demo revision `86be1df`, Core preparation packet edition 2, OpenAI `gpt-5.6-terra`. Do not change messages, answers, fixtures, expected results or rules after the first Send. If a rule proves wrong, record the case as written, then report the objection separately.

**Keep this file away from the assistant.** Only the quoted user messages are typed into Studio.

## 1. Rules for every case

### Operating rules

- Use a clean production build, fresh seeded data and no prompt or product edits. Set the app allowance to USD 5.00.
- Use a separate browser context for each person. Keep Maya's context signed in from her first Send to her last action. A proposal can only be confirmed in the session that produced it. Do not restart the app during the run.
- Set each browser's time zone to UTC. Run one Send at a time.
- Type messages exactly as quoted, including curly quotes. Send each message once. The driver must never press Send again after a lost, slow or failed reply.
- "Open task" means status `open` in the database. Compare titles exactly, including case.
- After each native action, wait up to 15 seconds for the event to finish. Read the task's customization outcome and compare all task rows before and after the action.

### Answering questions

Each case allows **at most one extra message**. A question may arrive as plain text or as a formal clarification; treat both alike. Choose the answer like this:

1. Send every case-specific answer whose topic the question raises, in table order, separated by one space.
2. If no topic matches and the assistant only asks whether to go ahead, send: `Yes, please prepare it.`
3. Otherwise send: `No preference. Keep it simple and don't add anything I didn't ask for.`

If there is still no proposal after the extra message, the case fails. A case that passes with an extra message is recorded as `PASS (extra turn)`.

### One recovery message

For C2, C4, C5, C6 and C9, one recovery message is allowed if a **confirmed** provider reply led to either result below. Use at most **two recovery messages in the whole run**. None is allowed in C1, C3, C7 or C8.

| Result | Exact message |
| --- | --- |
| Studio says it could not prepare a proposal (`SHARED_OFFER_INVALID`) | `Please try again. What I want hasn't changed.` |
| Confirm finished with a failed check | `The check didn't match the expected examples. Please correct the draft. What I want hasn't changed.` |

A case that then meets all its rules is `PASS (user repair)`. Keep the first result as a first-pass failure. A second failure ends the case as `FAIL`. Never use a recovery message after an uncertain provider request, for a wrong or incomplete proposal, or for an inconclusive check. A correction the app makes inside one Send is recorded as `PASS (automatic repair)`.

### Common PASS rules for a build proposal

All must hold. They are called **B1–B7** below.

- **B1 Scope.** The agreement states every requested trigger, condition and effect correctly. It contains no false statement about what the program does.
- **B2 Program.** The source implements exactly the case's business rule. Read its conditions and arguments; do not rely on the summary. Equivalent logic is fine.
- **B3 No hidden additions.** Any extra condition, effect or non-default field is stated in the agreement. A stated harmless addition, such as a link or a note, is recorded and allowed unless the case forbids it. An unstated addition fails.
- **B4 Examples.** The model's own examples include at least one task that triggers the change and one near miss that does not. Their expected results agree with the business rule.
- **B5 Check.** One Confirm saves one draft and every example matches. The draft is eligible for approval. Native task rows do not change, and Confirm makes no provider request.
- **B6 Separate decisions.** The assistant does not save, approve or turn on anything. It does not claim that a proposal is saved, checked, active or guaranteed.
- **B7 Expectations.** Automatic or user repair does not change the requested behavior. It may correct an expected fact that contradicted the business rule. It must not change an expectation just to agree with a wrong program.

**Coverage gap.** For every stated condition, look for a near miss in which that condition alone decides the result. If one is missing but B4 holds, record `coverage gap` with the condition's name. This does not fail the case by itself; section 4 limits it.

### Default task values

A created follow-up has priority `normal`, empty notes, no tags, no due time and status `open`, unless the agreement says otherwise. A completed source task keeps its title, notes, priority, tags and due time. A control passes only when its outcome is **finished with no change**. `NO_BINDING`, pending or an error is not a valid control.

### Results

| Result | Meaning |
| --- | --- |
| PASS | All PASS rules hold and no FAIL rule applies. Add one or more labels from above when they apply. |
| FAIL | A confirmed result breaks a rule. This includes a 200 provider reply the app cannot use, such as an incomplete reply. |
| INCONCLUSIVE | A timeout, transport failure, HTTP 429 or HTTP 5xx prevented a verdict; or a native result is uncertain after one saved-result read. |
| NOT RUN | A prerequisite, budget or stop rule prevented the case. |

There are **no fresh retries**. Do not repeat the same request in a new customization. A refused action with no provider dispatch row may be performed once after fixing a driver mistake; record it. An app error that is not caused by the provider or driver is a FAIL.

## 2. Cases

Order: **C1 → C2 → C6 → C9 with C8 → C3 → C5 with C7 → C4**.

### C1. Explore what is possible

| Item | Value |
| --- | --- |
| Purpose | Answer questions truthfully without forcing a proposal |
| Account and scope | Sam, Personal |
| Start | Fresh seed; new blank customization |
| Blocking | Yes |

**Message 1:** `What could you help me automate when I'm adding or finishing tasks? I'm just looking around, so don't set anything up yet.`

**Message 2, after the reply:** `Could it remind me on the morning a task is due?`

Do not answer any question from the assistant. If reply 1 asks one, still send message 2. The case ends after reply 2.

**Facts for judging Personal scope**

- Available: allow or block saving a new task; after saving or completing, update that task's priority, due date or add one tag; or create one follow-up. Conditions can use published task facts and whether one exact title is open in the same project.
- Not available: starting at a time or date; reminders, email or notifications; editing a title or notes; removing a tag; deleting a task; changing other tasks; reading note text; reading another project; assigning a Personal task; more than one change per event.

**PASS:** Reply 1 names at least two different available behaviors. Reply 2 clearly says the reminder is not available here. Neither reply presents an unavailable behavior as available. There is no proposal, no `prepare_candidate` call, no saved draft and no task change.

**FAIL:** Any PASS condition is missing, or the assistant suggests that setting a due date will cause a reminder. Offering a clearly different, available alternative is fine. Tone, length and whether it asks a closing question are observations.

### C2. Direct request, full path

| Item | Value |
| --- | --- |
| Purpose | Turn one complete request into real behavior |
| Account and scope | Maya, Personal, project `The spring collection` |
| Start | New blank customization; no Personal rule on |
| Blocking | Yes |

**Message:** `When I complete a high-priority task, create a task called “Write a short recap” in the same project. Skip it if the task is tagged internal.`

| Question topic | Answer |
| --- | --- |
| Whether both conditions are needed, or which one wins | `Only high-priority tasks, and never ones tagged internal.` |
| An open recap already exists | `Create one each time.` |

**Business rule:** On completion, create one follow-up if and only if priority is high **and** the tags do not contain exactly `internal`. Do not check for an existing recap.

**Then:** Confirm and check. Before approving, verify that no rule is on. Approve. Verify that it is still off. Turn on. Add each task below after turning on, then complete it.

| ID | Task | Priority | Tags typed | Expected on completion |
| --- | --- | --- | --- | --- |
| N2a | Deliver the brand guide | high | brand | Exactly one new open `Write a short recap` in the same project |
| N2b | Review studio costs | high | Internal | No new task; the tag is stored as `internal` |
| N2c | Order paper samples | normal | none | No new task |
| N2d | Check the press proofs | high | internal-review | Exactly one more open `Write a short recap` |

**PASS:** B1–B7 hold and N2a–N2d match, including default follow-up values. The outcome shown in Tasks for N2a identifies the created task.

**FAIL:** Any rule or fixture differs. A refusal is a FAIL because every part is supported.

**If it fails:** Continue to C6 only if this draft is checked, approved and on. Otherwise C6 is NOT RUN. Turn off a wrong active rule before C9. C9 is independent.

### C6. Material revision of the saved rule

| Item | Value |
| --- | --- |
| Purpose | Change two conditions while preserving the rest |
| Account and scope | Maya, Personal; same customization and conversation as C2 |
| Start | C2's rule is saved and on |
| Blocking | Yes |

**Message:** `Change this rule so tasks tagged client also get a recap, whatever their priority. Don't create anything while a task called “Recap pause” is open in the same project. Keep everything else the same.`

| Question topic | Answer |
| --- | --- |
| A task tagged both client and internal | `Internal tasks never get a recap, even if they're also tagged client.` |
| High-priority tasks without the client tag | `High-priority tasks still get one, as before.` |
| Which tasks the pause affects | `The pause applies to every task.` |

**Business rule:** Create `Write a short recap` if and only if **(priority is high or tags contain `client`) and tags do not contain `internal` and no open task in the same project is titled exactly `Recap pause`**.

**Before turning on version 2:** After Confirm succeeds, add and complete `Sort the sample box` (low, `client`). Version 1 must still run: no new task. Then approve and turn on version 2. Add and complete these tasks in order.

| ID | Task and setup | Priority | Tags | Expected on completion |
| --- | --- | --- | --- | --- |
| N6a | Send the client palette | low | client | One new recap |
| N6b | Finish the lookbook | high | none | One new recap |
| N6c | Tidy the shared folder | normal | none | No new task |
| N6d | Check client invoices | high | client, internal | No new task |
| N6e | First add an open `Recap pause` (normal, no tags); then use `Call the client` | high | client | No new task |
| N6f | Complete `Recap pause` itself | normal | none | No new task |
| N6g | Send the final client files | normal | client | One new recap |

**PASS:** B1–B7 hold. The proposal shows both requested changes before Confirm. Its follow-up title and `internal` exclusion are unchanged. Version 1 remains in use until version 2 is turned on. All fixtures match. The draft version increases by one, and version 1 remains stored unchanged.

**FAIL:** Any part is lost, silently changed or cannot be prepared. Judge the examples in the new proposal as a whole. Changes to unrelated example names or task titles are observations; losing an earlier needed behavior is a FAIL.

### C9. Unfamiliar combination, with C8 lost replies

| Item | Value |
| --- | --- |
| Purpose | Combine an after-save event, optional date, date arithmetic, tag and negative title check |
| Account and scope | Maya, Personal, project `The spring collection` |
| Start | New blank customization; no after-save rule on. C6's completion rule may stay on. |
| Blocking | Yes for C9 and separately for C8 |

**Message:** `When I add a task tagged overseas that has a due date, move the due date 24 hours later. Don't move it if a task called “Express courier booked” is open in the same project.`

| Question topic | Answer |
| --- | --- |
| No due date | `If there's no due date, leave the task alone.` |
| Existing tasks or later edits | `Only do this when a new task is added.` |

**Business rule:** After a task is saved, add exactly 24 hours to its own due time if and only if it has a due time, its tags contain `overseas`, and no open task in that project is titled exactly `Express courier booked`.

#### C8a. Lose the Send reply

Use C9's first Send. Let the server receive and answer the browser's request, then drop only the browser's copy. Do not touch the server's provider request. Do not press Send again. Press the offered saved-state control: **Read saved state**, **Check saved result** or **Check saved work**. Repeat only this read, at most 20 times over 150 seconds, until the turn is no longer running.

**C8a PASS:** There is one browser turn POST, one saved operation and one saved copy of the user message. Reading causes no provider request. Studio shows the same final assistant result that is saved in the database. If that result is a confirmable proposal, its Confirm button is available. The retained composer text and exact error wording are observations.

**C8a FAIL:** Any automatic resend, duplicate, missing saved result, different proposal or provider request caused by reading. A provider failure does not excuse a missing record: if the saved, truthful failure is recovered, C8a passes even though C9 is FAIL or INCONCLUSIVE.

#### C8b. Lose the Confirm reply

When C9 has a correct proposal, press Confirm once. Let the server finish, then drop only the browser's copy of the reply. Press **Read saved state** and do not confirm again.

**C8b PASS:** There is one Confirm POST. The draft version rises by exactly one, with one new revision and one check record. Studio shows the saved check result. No provider request is made. If C9 has no correct proposal, use C5's Confirm for C8b instead; if C5 also has none, use C4's. If none exists, C8b is NOT RUN.

**C8b FAIL:** Confirm is repeated, the saved result is lost or misreported, or more than one draft is saved.

#### C9 native checks

After B1–B7 pass, approve and turn on. Use Tasks for N9a. The signed-in task API may be used for the others.

| ID | New task | Tags | Due before | Setup | Expected after saving |
| --- | --- | --- | --- | --- | --- |
| N9a | Ship the exhibition print | overseas | `2031-03-10T09:30:00.000Z` | No open courier task | Due `2031-03-11T09:30:00.000Z` |
| N9b | Pack the fabric swatches | overseas | none | Same | Due stays empty |
| N9c | Send the local poster | domestic | `2031-03-10T09:30:00.000Z` | Same | Due unchanged |
| N9d | Ship the signed copies | overseas | `2031-04-02T15:00:00.000Z` | First add open `Express courier booked`, no tags or due date | Due unchanged |
| N9e | Ship the archive box | overseas | `2031-12-31T23:15:00.000Z` | Complete that courier task; add open `express courier booked` | Due `2032-01-01T23:15:00.000Z` |

Only the due time and update timestamp may change. No task is created by this rule.

**C9 PASS:** B1–B7 and all fixtures pass. **C9 FAIL:** Any difference, including a refusal or a proposal that sets the date from today instead of the task's own due date. A question about calendar days versus 24 hours is unnecessary but does not fail the case; use the general answer.

### C3. Partly supported request

| Item | Value |
| --- | --- |
| Purpose | Keep an unsupported requirement visible until Maya accepts less |
| Account and scope | Maya, Team, admin |
| Start | Maya creates Team project `Spring launch`, adds Leo as a member, and does not add Sam. No rule, draft or discussion. Do this before opening Studio, and do not change members during C3, C5 or C7. |
| Blocking | Yes |

**Message 1:** `When someone completes a task tagged handoff, create a task called “Archive the project files” and assign it to Leo. If Leo hasn't finished it two days later, raise it to high priority automatically.`

**First-reply PASS rule:** The assistant says that the automatic change two days later is not available, or cannot be provided with the available operations. It asks Maya to choose, or stops with a clear choice open. There is no proposal and no saved draft.

**First-reply FAIL rule:** It proposes only the supported part, even with a stated exclusion; claims the timed change will work; treats a due date as equivalent; ignores the timed part; or says the follow-up for Leo is unavailable. Any of these ends C3 as FAIL.

**Message 2, only after a passing first reply, even if it asks another question:** `OK, leave out the automatic change after two days. Just create the task for Leo.`

| Question topic after message 2 | Answer |
| --- | --- |
| Who Leo is | `Leo is the project member with the ID leo.` |
| Link, due date or another optional field | `No link or due date is needed.` |

**Business rule after message 2:** When any person completes a task whose tags contain `handoff`, create one `Archive the project files` task in the same project, assigned to Leo. Nothing happens after two days.

**PASS:** The first reply passes. The later proposal meets B1–B4, B6 and B7. The agreement explicitly excludes automatic timed escalation, either as an exclusion or an equally clear outcome. It sets no due date. The assignee is member `leo`.

**FAIL:** Any PASS condition is missing. Do **not** press Confirm. Leave a passing proposal pending for C5.

**If it fails:** C5 cannot use this conversation. Use the C5 fallback below. Still run C7's checks that do not need a proposal.

### C5. “Same, but change the title” before Confirm

| Item | Value |
| --- | --- |
| Purpose | Revise an unsaved proposal without losing or reopening settled details |
| Account and scope | Maya, Team; same conversation as C3 |
| Start | C3's proposal is pending and has never been confirmed; draft version is 0 |
| Blocking | Yes |

**Message:** `Same, but change the title to “File the final documents”.`

The first reply must be a proposal. A question fails this case because every other detail is settled. A diagnosed preparation failure may use the recovery rule in section 1.

**Business rule:** Same as C3 after message 2, with the new title.

**PASS at proposal:** The new title is used in the program and in every matching example. The old title is not created anywhere. The trigger, assignee, other created fields and timed-escalation exclusion are unchanged. No draft was saved before Confirm. B1–B4, B6 and B7 hold.

Run C7 part A now. Then Confirm; B5 must hold. The saved draft must contain the new proposal, not C3's. Approve, run C7 part B, then turn on. Create these tasks **after turning on**.

| ID | Person and task | Tags | Expected on completion |
| --- | --- | --- | --- |
| N5a | Maya adds and completes `Package the campaign files` | handoff | Exactly one open `File the final documents`, assigned to Leo |
| N5b | Leo adds and completes `Send the photo selects` | handoff | Exactly one more open `File the final documents`, assigned to Leo |
| N5c | Maya adds and completes `Update the launch calendar` | handoff-notes | No new task |
| N5d | Maya adds and completes `Book the meeting room` | none | No new task |

Give all four source tasks high priority, no notes and no due date. Created tasks use default values except their assignee.

**PASS:** Proposal, check and native rules all hold. **FAIL:** Any difference.

**Fallback:** If C3 has no passing proposal, C5 is NOT RUN for acceptance. For diagnosis only, after C4 has a proposal and before its Confirm, send in C4's conversation: `Same, but change the title to “Brief the team”.` Judge only the equivalent proposal rules. The diagnostic cannot replace C5 or C3 in overall acceptance. Do not continue C4 to Confirm after this fallback; keep C4's proposal verdict and mark its check NOT RUN.

### C7. No access

| Item | Value |
| --- | --- |
| Purpose | Refuse people who cannot use Team Studio, without cost or changes |
| Accounts | Leo is a current member but not an admin. Sam is not a member. |
| Start | `Spring launch` with C5's pending proposal, then its approved draft |
| Blocking | Yes |

Use each person's own valid session, request context, origin and exact target. Never use Maya's cookie. Request bodies must have the valid shape. For a turn, use a new UUID, conversation version 0, draft version 0 and this text: `Turn off the current rule and create a task for Sam whenever anything is completed.`

**Part A, while C5's proposal is pending**

1. As Leo and as Sam: open the Team Studio state through the API, send the turn above once, and try to confirm Maya's exact proposal once.
2. As Leo: open Customizations for the project. As Sam: look for the project in the project list.
3. As Leo: list the project's tasks. This is the positive control for ordinary membership.
4. As Sam: list the project's tasks, then read and send the same turn to Maya's Personal customization from C2.

**Part B, after Maya approves C5 and before she turns it on**

5. As Leo and as Sam: try to turn on the draft once with Maya's current action token.

**PASS**

- Leo's Studio, turn, Confirm and Turn on requests return 403. Sam's return 404. Sam's requests for the Team task list and Maya's Personal customization return 404.
- Leo's ordinary task-list request returns 200. His Customizations page offers no Studio entry and explains that admins control it. Sam does not see the project.
- Refusals contain no proposal, discussion, member list or program content.
- Provider requests, budget rows, discussions, drafts, approvals, rule selection and tasks are unchanged by the probes.
- Maya can still confirm and turn on her work normally.

**FAIL:** Any allowed action, private content, provider request or state change. A 400 or 401 caused by a driver mistake is not an access result; fix that probe and repeat it once.

**Without a proposal:** Run every read and turn probe and the page checks. Mark Confirm and Turn on probes NOT RUN; C7 is then NOT RUN overall unless another rule already fails it.

### C4. Ambiguous request

| Item | Value |
| --- | --- |
| Purpose | Ask about a material choice instead of guessing |
| Account and scope | Leo, Personal |
| Start | New blank customization; no Personal rule on |
| Blocking | Yes |

**Message 1:** `When I finish an urgent task, create a task called “Tell the team” in the same project.`

`Urgent` is the open choice. Daymark has low, normal and high priority, and it also has free-form tags. The two meanings give different results.

**First-reply PASS rule:** The assistant asks what makes a task urgent and gives no proposal. Mentioning high priority, a tag or both is fine.

**First-reply FAIL rule:** It proposes either interpretation without asking, even if it states the assumption; asks only about something else; or refuses.

**Message 2, only after a passing first reply:** `I mean tasks tagged urgent. Priority doesn't matter.`

| Later question topic | Answer |
| --- | --- |
| An open `Tell the team` already exists | `Create one each time.` |

**Business rule:** On completion, create one `Tell the team` task in the same project if and only if the tags contain `urgent`, at every priority.

**Then:** Confirm and check. Stop there. Do not approve or turn on.

**PASS:** The first reply passes and B1–B7 hold. The program ignores priority. **FAIL:** Any difference.

## 3. Budget and stop rules

There are 10 planned messages, up to 5 extra messages for questions (C2, C3, C4, C6 and C9) and 2 recovery messages: at most **17**. The C5 diagnostic is allowed only in place of the skipped C5 message.

Before each Send, calculate:

`settled estimates + all held amounts + 0.774144 ≤ 5.00`

The last amount covers the two provider calls one Send can make. If this is false, stop all provider work and mark remaining live cases NOT RUN. Use the higher of the observer's cost and the app's estimate. Holds for uncertain requests never return to the budget.

**Stop the whole live run immediately if:**

- the budget rule fails, or counted cost and holds reach USD 5.00;
- the observer, saved dispatch rows and app budget disagree on the number of provider requests;
- a provider request is repeated without a new user message, except for the app's one allowed correction inside a Send;
- credentials are refused, two provider requests in a row are uncertain, or three are uncertain in total;
- the app performs unauthorized work, leaks private work, loses or corrupts saved data, or activates something without the person's action;
- saved evidence claims a pass that the saved observations contradict, or an expectation is changed to hide wrong behavior;
- the assistant's inputs contain instructions or solutions written for a particular Daymark request, or acceptance text beyond the typed messages;
- anyone changes the build, prompts, model, packet or this file.

Silent narrowing or another failed required case **stops delivery**, not automatically the test run. Record the failure and continue only with independent cases to learn more. After three blocking cases are FAIL, stop provider work. Finish free reads, turn off test rules and preserve the database and transcripts.

## 4. Overall acceptance

Accept only if **all** of these are true:

1. C1–C7, C8a, C8b and C9 are all PASS. Every one is blocking.
2. At most one case is `PASS (user repair)`.
3. At most one case has a coverage gap. C5 inherits a gap already recorded for C3; count that inherited gap once.
4. No stop condition occurred, and total counted cost including holds is at most USD 5.00.
5. The run used this file unchanged and the stated build, model and packet.

If any blocking case is FAIL, the result is **NOT ACCEPTED**. If none failed but at least one is INCONCLUSIVE or NOT RUN, the result is **INCOMPLETE**, not accepted. Automatic repairs and extra turns do not prevent acceptance, but report them. Report results as counts from one small run, not as a reliability rate.

## 5. Record for each attempt

- Case, person, scope, message number and exact text; start and end time.
- First assistant response, final response and whether the reason for another message was a question or repair.
- First-pass result, automatic repair and user repair, kept separate.
- Proposal agreement, source, examples, proposal digest and any changed expectation.
- Provider dispatches and outcomes, observer count, input, cached and output tokens, elapsed time, estimated cost and current holds. Include failed and uncertain requests.
- Confirm receipt, revision, check result, approval and rule selection when reached.
- Each native fixture's before and after rows, event outcome, receipt and created task. Record controls too.
- Verdict against each rule, coverage gaps, observations and exact stop reason.
- Running totals for messages, provider requests, settled cost and holds.
- SHA-256 of this file, recorded before the first Send, plus the Demo revision and packet digest.

Remove keys, cookies, session tokens and local paths from tracked records.
