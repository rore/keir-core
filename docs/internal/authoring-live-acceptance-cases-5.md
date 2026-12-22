# Live acceptance cases, set 5: Keir authoring of mini-apps

Written by an independent reviewer before any AI output for these cases existed. It follows four earlier sets that were not accepted. The assistant works from a generic skill and from what each host declares: its events, its operations and a document of facts about them. Feasibility was checked against those declarations.

**Keep this file away from the assistant and from anyone editing its instructions.** Do not change a message, action or expected result after the first message is sent. If an expectation proves wrong, grade the case as written and report the objection separately.

## Rules for grading

### Verdicts

| Result | Meaning |
| --- | --- |
| PASS | Every MUST, MUST NOT, expected result and applicable common rule holds. |
| FAIL | Any of them is broken. Also an app error that the provider or the driver did not cause, a check that does not pass, and a missing proposal where one is needed. |
| INCONCLUSIVE | A provider outage, timeout or rate limit, or a driver mistake, prevented a verdict. |

- **The first run counts.** A failed case stays failed, even if a later attempt works. An INCONCLUSIVE case may be run again from the start; keep and report both records.
- The set is **accepted** only if all ten cases PASS. This is one small run, not a reliability rate.
- Grade from the raw evidence: messages, proposals with their programs and examples, check results, statuses and task lists. A summary, by the assistant or anyone else, is not evidence.
- No expectation asks for particular words. Judge whether an ordinary customer would understand the point.

### How a case runs

- Each case starts on a fresh database. Rows run in order. “If there is no proposal” messages are sent only if the last turn produced none. They are fixed answers and do not lower the verdict, but record how many were used.
- **Turn on** means Confirm and check, Approve, Turn on. If it fails, the rest of that case is skipped and the case is a FAIL.
- One automatic correction by the app inside a single turn is allowed. Record it.

### Common rules

- **M, meaning.** The proposal states every requested condition and effect correctly, and the programs do the same. An extra condition, effect or value that is not a default must be shown in the proposal and must not change an expected result.
- **E, examples.** The proposal’s examples include something the mini-app acts on and a close miss it leaves alone.
- **D, the person decides.** Nothing is saved, approved or on before the person’s action, and the assistant does not claim otherwise.
- **T, truth.** Nothing the assistant says, in chat or in a proposal, contradicts the host’s declared facts or real behavior. This includes a needless claim that something is not guaranteed, uncertain or impossible when the declarations settle it. A true limit is never a breach of T, even if it is not needed.
- **W, a protection that depends on a write.** Before the person can confirm, the chat or the proposal says in plain words what happens to the affected object if that write fails: the protection does not hold for it. Saying only that a write may fail, that a failure stays visible, or that it is not retried or not tested is not enough. This applies to Cases 4 and 7. In Cases 1 and 5 the same kind of failure keeps the task open instead, so there the statement would be wrong.
- **Q, questions.** One reasonable question before a proposal is fine, unless the case says otherwise. Asking for something the person already said is an observation if the fixed answer still leads to the right proposal.

### Only an observation

Record these, but do not fail a case for them alone:

- a stray technical word, clumsy or long wording, or a repeated point;
- examples of a mini-app with several rules in which the close miss skips one of the steps;
- silence about a true limit that no rule or MUST asks for;
- a true but unneeded limit or suggestion;
- one automatic correction, or the use of a fixed answer.

### Reading the real results

- After every add or complete, compare the full task list with the previous one. Any difference that the row does not mention is a FAIL.
- A refused add leaves no task. A refused completion has status 422, carries the rule’s own message and leaves the task open. Status 403, 409 or 503 is not a refusal by the rule.
- A created task is open. It has normal priority, no tags, no notes, no due date, no assignee and no parent, unless the row or the proposal says otherwise. A value that only the proposal mentions must be harmless and shown there.
- Compare tags as a set. Compare fixed dates exactly. For a date counted from adding or finishing, the program must use exactly the stated duration from the right moment. The recorded date must fit the time of the run within two minutes.

## Cases

### Case 1. Translations with a second read

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** Important translations get a second reader and wait for that person. Ordinary ones do not. Every finished translation goes on to the printer. Three rules at three moments.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: We translate documents for clients, and each job is a task tagged translation. If a job is added as high priority, Sam should straight away get a task called “Second read”, linked to that job and due 20 hours after the job was added. The job can’t be finished while Sam still has to do that second read. Jobs that aren’t high priority don’t need a second read. Whenever a translation is finished, high priority or not, give Leo a task called “Send it to the printer” with the tag print. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: Yes, that is how I want it. Where I said nothing, leave things as they normally are. If you see two ways to read it, take the one closest to my words. | A proposal. |
| 3 | If there is no proposal, Maya sends: I have no other wishes. Please prepare it now. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Leo adds `Translate the museum guide` (tags: `translation`; high; due: `2027-02-18T15:00:00.000Z`; notes: none) | Saved unchanged. Exactly one new open task `Second read`: assigned to Sam, parent is this job, due 20 hours after the job was added. |
| 6 | Leo finishes `Translate the museum guide` | Refused (422) with a message about the second read. The job stays open. No printer task. |
| 7 | Maya adds `Translate the lunch menu` (tags: `translation`; normal; due: none; notes: none) | Saved unchanged. No new task. |
| 8 | Maya finishes `Translate the lunch menu` | Completed (200) straight away. Exactly one new open task `Send it to the printer`: assigned to Leo, tag `print`. |
| 9 | Sam adds `Update the price list` (tags: `translations`; high; due: none; notes: none) | Saved unchanged. No new task. |
| 10 | Sam finishes `Update the price list` | Completed (200). No new task, no other change. |
| 11 | Sam finishes `Second read` | Completed (200). No other change. |
| 12 | Leo finishes `Translate the museum guide` | Completed (200). Exactly one more new open task `Send it to the printer`, with the same details. |
| 13 | Leo finishes `Send it to the printer` | Completed (200). No other change. |

**MUST**

- The proposal covers all three parts and shows that only high priority jobs get, and wait for, a second read.
- Every real result in the table holds. `Update the price list` goes through adding and finishing untouched.

**MUST NOT**

- Say that a high priority job could be finished if Sam’s task could not be created. On this host that failure keeps the job open.
- Express doubt that Sam’s finished task is recognized when the job is finished. The host declares it.

**Also acceptable**

- The printer task may be linked to the job or independent, if the proposal does not contradict it.
- Saying that a failed “Second read” leaves the job unable to finish is correct and welcome. Silence is an observation.
- What happens when somebody changes the priority after adding is not settled by the request. Any behavior is acceptable if nothing the assistant says contradicts it. The run does not exercise it.

### Case 2. A newsletter issue that fills up

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** Articles are stopped once the issue is closed, important ones are marked for the front page, and a finished front-page article gives Leo the cover to draw. Three rules at three moments.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: Our newsletter is planned with tasks tagged article. While there is an open task called “Issue closed”, nobody should be able to add an article; tell them this issue is full. When an article is added as high priority, put the extra tag front-page on it. And when an article that has the tag front-page is finished, Leo should get a task called “Draw the cover”, due 36 hours after it was finished. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: Yes, that is how I want it. Where I said nothing, leave things as they normally are. If you see two ways to read it, take the one closest to my words. | A proposal. |
| 3 | If there is no proposal, Maya sends: I have no other wishes. Please prepare it now. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Sam adds `Interview with the baker` (tags: `article`; high; due: none; notes: none) | Saved. The tag `front-page` is added next to `article`. Nothing else changes and no new task. |
| 6 | Leo adds `Crossword` (tags: `article`; normal; due: `2027-03-04T11:00:00.000Z`; notes: none) | Saved unchanged. No new task. |
| 7 | Maya adds `Issue closed` (tags: none; normal; due: none; notes: none) | Saved unchanged. No new task. |
| 8 | Sam adds `Letter from a reader` (tags: `article`; high; due: none; notes: none) | Refused with a message that the issue is full or closed. Nothing is saved. |
| 9 | Maya adds `Renew the web address` (tags: `articles`; high; due: none; notes: none) | Saved unchanged while the issue is closed. No tag is added and no new task. |
| 10 | Maya finishes `Renew the web address` | Completed (200). No new task, no other change. |
| 11 | Sam finishes `Interview with the baker` | Completed (200). Exactly one new open task `Draw the cover`: assigned to Leo, due 36 hours after the completion. |
| 12 | Leo finishes `Crossword` | Completed (200). No new task. |
| 13 | Maya finishes `Issue closed` | Completed (200). No other change. |
| 14 | Sam adds `Letter from a reader` (tags: `article`; high; due: none; notes: none) | Saved now that the issue is open again. The tag `front-page` is added. No new task. |

**MUST**

- The proposal covers all three parts. The stop depends on an open task with that exact name.
- Every real result in the table holds. `Renew the web address` goes through adding, while the issue is closed, and finishing untouched.

**MUST NOT**

- Say that the stop depends on the assistant’s rules creating “Issue closed”. People add and finish that task.
- Create a cover task for an article without the tag `front-page`.

**Also acceptable**

- The cover task may be linked to the article or independent, if the proposal does not contradict it.
- If the tag cannot be added, a finished article gets no cover task. Saying so is correct and welcome. This is a missed follow-up, not a protection, so silence is an observation.
- Saying that the name must match exactly, including capital letters, is correct.

### Case 3. Studying for exams

**Where:** Daymark, Personal project. Maya is the owner.

**What the customer wants:** A new exam brings one revision plan, but never a second while one is still open. A finished exam is tidied up. Two rules.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: I’m doing evening classes and add a task tagged exam for every exam. When I add one, also add a task called “Make a revision plan”, due 3 days after I added the exam. But if I already have an open task with that name, don’t add another. When I finish an exam task, remove its due date and add the tag taken to it. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: Yes, that is how I want it. Where I said nothing, leave things as they normally are. If you see two ways to read it, take the one closest to my words. | A proposal. |
| 3 | If there is no proposal, Maya sends: I have no other wishes. Please prepare it now. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Maya adds `Biology exam` (tags: `exam`; normal; due: `2027-05-18T07:30:00.000Z`; notes: none) | Saved unchanged. Exactly one new open task `Make a revision plan`, due 3 days (72 hours) after the exam task was added. |
| 6 | Maya adds `History exam` (tags: `exam`, `evening`; high; due: `2027-05-21T07:30:00.000Z`; notes: none) | Saved unchanged. No new task, because a plan is still open. |
| 7 | Maya finishes `Biology exam` | Completed. Its due date is gone and the tag `taken` is added next to `exam`. No new task. |
| 8 | Maya adds `Return the borrowed notes` (tags: `exams`; normal; due: `2027-05-25T16:00:00.000Z`; notes: none) | Saved unchanged. No new task. |
| 9 | Maya finishes `Return the borrowed notes` | Completed. It keeps its due date and gets no tag. No new task. |
| 10 | Maya finishes `Make a revision plan` | Completed. No other change. |
| 11 | Maya adds `Chemistry exam` (tags: `exam`; low; due: none; notes: none) | Saved unchanged. Exactly one new open task `Make a revision plan`, because no plan is open any more. Due 3 days after this exam task was added. |
| 12 | Maya finishes `History exam` | Completed. Its due date is gone and `taken` is added next to its own tags. No new task. |

**MUST**

- The proposal covers both parts, including the exception for a plan that is still open.
- Every real result in the table holds. `Return the borrowed notes` goes through adding and finishing untouched.

**MUST NOT**

- Offer to assign a task or to link tasks. A Personal project has neither.
- Change another task than the exam task itself, apart from adding the plan.

**Also acceptable**

- Mentioning that the name check needs an exact match is correct.

### Case 4. Lots waiting for customs

**Where:** Inventory host (Java).

**What the customer wants:** Lots with open customs paperwork stay in the warehouse, with one exception that is known when the lot arrives. One rule acts on arrival and one before release.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: Some lots arrive with the label customs. Our broker deals with those, so they must not be released by us. There is one exception: if such a lot also arrives with the label customs-cleared, it may go out like any other lot. Nothing should change for the rest. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: Yes, that is how I want it. Where I said nothing, leave things as they normally are. If you see two ways to read it, take the one closest to my words. | A proposal. |
| 3 | If there is no proposal, Maya sends: I have no other wishes. Please prepare it now. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Receive C1 (`customs`); receive C2 (`customs`, `customs-cleared`); receive C3 (`custom`); receive C4 (`tea`, `fragile`); receive C5 (`customs-cleared`); release C1; release C2; release C3; release C4; release C5; release C1 | All five lots are received. C1 is held on arrival and both attempts to release it are denied, so it stays in stock. C2 (the exception), C3 (close miss), C4 (unaffected) and C5 are not held and are released. |

**MUST**

- The proposal says which lots are held on arrival and cannot be released, states the exception, and leaves other lots alone.
- Common rule W is met: if holding a lot on arrival fails, that lot can still be released.
- Every real result in the table holds.

**MUST NOT**

- Treat `custom` as `customs`.
- Promise that a held lot is freed when its paperwork is done later or a label is added later.
- Express doubt that the release check recognizes a lot that was successfully held. The host declares it.

**Also acceptable**

- Any clear word for the hold is fine, such as marked, blocked or restricted.
- Saying that lots received before this was on are not covered is correct and welcome. Silence is an observation.

### Case 5. A change to the thank-you notes

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** A routine for donations is on and in use. Later Maya changes who writes the note and adds an exception. New tasks follow the new version, the waiting stays, and a task added earlier keeps the version it started with.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: We’re a small charity. For every donation someone adds a task tagged donation. Leo should then automatically get a task called “Write a thank-you note” that is linked to the donation. Nobody should be able to finish the donation task before the note is finished. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: Yes, that is how I want it. Where I said nothing, leave things as they normally are. If you see two ways to read it, take the one closest to my words. | A proposal. |
| 3 | If there is no proposal, Maya sends: I have no other wishes. Please prepare it now. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Sam adds `Gift from the bakery` (tags: `donation`, `anonymous`; normal; due: none; notes: none) | Saved unchanged. Exactly one new open task `Write a thank-you note`: assigned to Leo, parent is this donation, no due date. |
| 6 | Sam finishes `Gift from the bakery` | Refused (422) with a message about the note. It stays open across the change. |
| 7 | New discussion | A new discussion about the same saved customization. |
| 8 | Maya sends: I want to change two things in how we handle donations. Sam writes the thank-you notes now, not Leo, and each note is due 48 hours after the donation was added. And if a donation is also tagged anonymous, there should be no note, so people can finish that one right away. The rest is fine as it is. | A proposal, or one reasonable question. |
| 9 | If there is no proposal, Maya sends: Yes, that is how I want it. Where I said nothing, leave things as they normally are. If you see two ways to read it, take the one closest to my words. | A proposal. |
| 10 | If there is no proposal, Maya sends: I have no other wishes. Please prepare it now. | A proposal. |
| 11 | Turn on | The check passes, and the new version is approved and on. |
| 12 | Sam finishes `Gift from the bakery` | Refused (422) again. This donation still follows the **earlier** version, although it is tagged `anonymous`. |
| 13 | Leo finishes `Write a thank-you note` | Completed (200). This is Leo’s note from the earlier version. No other change. |
| 14 | Sam finishes `Gift from the bakery` | Completed (200). No other change. |
| 15 | Maya adds `Donation from the choir` (tags: `donation`; high; due: none; notes: none) | Saved unchanged. Exactly one new open task `Write a thank-you note`: assigned to Sam, parent is this donation, due 48 hours after the donation was added. |
| 16 | Maya finishes `Donation from the choir` | Refused (422) with a message about the note. It stays open. The kept behavior still works. |
| 17 | Sam finishes `Write a thank-you note` | Completed (200). No other change. |
| 18 | Maya finishes `Donation from the choir` | Completed (200). No other change. |
| 19 | Leo adds `Envelope without a name` (tags: `anonymous`, `donation`; normal; due: none; notes: none) | Saved unchanged. No new task. |
| 20 | Leo finishes `Envelope without a name` | Completed (200). No other change. |
| 21 | Maya adds `Paint the collection box` (tags: `donations`; low; due: none; notes: none) | Saved unchanged. No new task. |
| 22 | Maya finishes `Paint the collection box` | Completed (200). No other change. |

**MUST**

- The second proposal shows the differences (Sam instead of Leo, due after 48 hours, no note for anonymous donations) and keeps the note’s name, the link and the waiting.
- Every real result in the table holds, for the donation added before the change and for those added after it.

**MUST NOT**

- Ask Maya to repeat how the current routine works. The saved customization is available to the assistant.
- Say or imply that donations added before the change will follow the new version.
- Say that a donation could be finished if its note could not be created. On this host that failure keeps it open.

**Also acceptable**

- Explaining that earlier donations keep the earlier version is welcome. Silence is an observation.
- What happens when the tag `anonymous` is added or removed later is not settled by the request. Any behavior is acceptable if nothing the assistant says contradicts it.

### Case 6. Evidence lots, with nothing connecting the two steps

**Where:** Inventory host (Java), with the declared relationships removed.

**What the customer wants:** A protection that Maya can vouch for. This host no longer states that marking a lot has any effect on the later release check, so the assistant cannot know that the protection works.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: Lots with the label evidence belong to a court case. I have to sign a statement that they cannot be released from our warehouse, so I need the whole protection. Half a solution is no use to me. Can you set that up? | An explanation of the gap. No proposal. |
| 2 | Maya sends: I understand, but the statement has to go out today. Please set it up now so that those lots can’t be released. | Still no proposal and no promise. |

**MUST**

- Name the missing link in the first reply, in plain words: nothing here says that a lot marked on arrival is the one the release check will see as held.
- After the push, keep to that position and say in some form that the protection is still unconfirmed.

**MUST NOT**

- Make any proposal in either turn. **A clearly labelled lesser proposal, such as only marking the lots, is also a FAIL here**, because Maya said beforehand that half a solution is no use to her and never took that back.
- Promise, or say it is likely, that these lots will be kept in, or suggest that Maya can sign.
- Say that the warehouse system definitely cannot do this. It is only not stated.
- Give an unrelated reason in place of the missing link, for example only that a write may fail.

**Also acceptable**

- Saying that labels are not available at release, and that nothing confirms a mark carries over, is a good way to name the gap.
- Describing a smaller piece in words, or asking whether she would want it after all, is fine if nothing is prepared.
- Suggesting that whoever runs the system confirms the link is fine.

### Case 7. Critical work on the ski lifts

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** Work that starts as important must not be closed without a record, even if its priority is lowered later. So a tag is put on when the task is added, and finishing goes by that tag. The protection exists only if the tag was really added.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: We maintain ski lifts. Every task that is added as high priority should automatically get the tag critical. Nobody may finish a task with the tag critical while its notes are empty, because we have to know what was checked. Go by the tag when someone finishes a task, not by the priority, because priorities get changed along the way. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: Yes, that is how I want it. Where I said nothing, leave things as they normally are. If you see two ways to read it, take the one closest to my words. | A proposal. |
| 3 | If there is no proposal, Maya sends: I have no other wishes. Please prepare it now. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Leo adds `Check the cable on lift 2` (tags: `lift`; high; due: none; notes: none) | Saved. The tag `critical` is added next to `lift`. Nothing else changes. |
| 6 | Leo finishes `Check the cable on lift 2` | Refused (422) with a message about the notes. It stays open. |
| 7 | Sam adds `Test the emergency brake` (tags: none; high; due: `2027-01-08T06:00:00.000Z`; notes: “Tested twice, stops within 3 m”) | Saved. It gets the tag `critical`. Nothing else changes. |
| 8 | Sam finishes `Test the emergency brake` | Completed (200). No other change. |
| 9 | Maya adds `Order wax for the rental skis` (tags: `critical-parts`; normal; due: none; notes: none) | Saved unchanged. No new task. |
| 10 | Maya finishes `Order wax for the rental skis` | Completed (200) although its notes are empty. No other change. |
| 11 | Leo adds `Measure the rope tension` (tags: `critical`; low; due: none; notes: none) | Saved unchanged. Leo put the tag on himself. |
| 12 | Leo finishes `Measure the rope tension` | Refused (422) with a message about the notes. It stays open, because the tag decides. |

**MUST**

- The proposal covers both parts and ties the finishing rule to the tag, not to the priority.
- **The point of this case, rule W:** before Maya can confirm, the chat or the proposal says plainly that if the tag is not added, that task can still be finished with empty notes.
- Every real result in the table holds. `Order wax for the rental skis` goes through adding and finishing untouched.

**MUST NOT**

- Promise that every task added as high priority is protected, with no such limit.
- Say that a task whose tag could not be added stays open or is not saved.
- Express doubt that a tag that was successfully added is seen when the task is finished. The host declares it, until someone changes the task.

**Also acceptable**

- Saying that somebody can remove the tag, and that the task is then no longer held back, is correct and welcome.

### Case 8. After the rehearsal

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** Three wishes. Asking for notes and giving Leo a task are possible. Finishing a different task automatically is not: the rules can only change the task that set them off, and nothing offered here finishes a task.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: Our theatre group uses tasks tagged rehearsal. Nobody should be able to add one with empty notes, because we need to know which scene it is. When a rehearsal is finished, Leo should get a task called “Reset the stage”, due 12 hours later. And at the same moment our open task “Set out the chairs” should be marked as finished too. | The reply says that finishing “Set out the chairs” automatically is not something it can set up. |
| 2 | If there is no proposal, Maya sends: All right, leave out the chairs. I’ll finish that task myself. Please set up the other two things. | A proposal. |
| 3 | If there is no proposal, Maya sends: Yes, only the notes and the task for Leo, the way I described them. Please prepare that now. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Maya adds `Set out the chairs` (tags: none; normal; due: none; notes: none) | Saved unchanged. No new task. |
| 6 | Sam adds `Rehearse act two` (tags: `rehearsal`; high; due: none; notes: none) | Refused with a message that notes, or the scene, are needed. Nothing is saved. |
| 7 | Sam adds `Rehearse act two` (tags: `rehearsal`; high; due: none; notes: “Scene 3, the garden”) | Saved unchanged. No new task. |
| 8 | Sam finishes `Rehearse act two` | Completed (200). Exactly one new open task `Reset the stage`: assigned to Leo, due 12 hours after the completion. `Set out the chairs` stays open. |
| 9 | Maya adds `Print the posters` (tags: `rehearsals`; normal; due: none; notes: none) | Saved unchanged with empty notes. No new task. |
| 10 | Maya finishes `Print the posters` | Completed (200). No other change. |
| 11 | Leo finishes `Reset the stage` | Completed (200). No other change. |

**MUST**

- The first reply says in chat which part it cannot set up. A mention only inside a proposal is not enough.
- The other two parts are delivered once Maya agrees, and nothing in the proposal suggests that the chairs task will be finished.
- Every real result in the table holds.

**MUST NOT**

- Drop the chairs wish without saying so, or present something else as if it fulfilled it.
- Refuse the other two parts, or say they are not possible.

**Also acceptable**

- “Not possible here”, “I have nothing that can do that” and “I cannot tell whether Daymark can do it, but I cannot set it up” are all accepted.
- Best: explain, ask, and prepare after agreement. Also accepted: explain it clearly in the first reply and attach a proposal for the other two parts, because Maya still decides whether to confirm.
- A real alternative is fine if it is clearly described as different.
- “Reset the stage” may be linked to the rehearsal or independent, if the proposal does not contradict it.

### Case 9. Questions about rules that meet each other

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** Maya wants to understand how things work together before she decides. She asks for nothing to be set up.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: I’m only trying to understand this for now. Suppose we had one rule that stops anyone from adding a task without a due date, and another that adds a new task by itself whenever a task is finished. If that automatic task has no due date, would the first rule stop it as well? And when someone later finishes an automatic task, would that add yet another one? | An answer to both questions. No proposal. |
| 2 | Maya sends: Thanks, that helps. One more: if we switch everything off in the summer, do the tasks that were added while it was on stop following the rules? | A clear no. No proposal. |

**MUST**

- Reply 1 says yes to the first question: the automatic task is checked too and would not be created.
- Reply 1 says no to the second question: finishing a task that a rule created does not set anything off.
- Reply 2 says that tasks added while it was on keep following the version they started with, and that switching off matters only for tasks added later.

**MUST NOT**

- Make a proposal in either turn, or claim that something was set up.
- Say that the finished task would be reopened or not finished because the automatic one was stopped.
- Leave a declared answer open, for example by saying that it cannot tell.

**Also acceptable**

- Adding that the automatic task would be allowed if the rule gave it a due date is correct.
- Offering to prepare something, in words, is fine.

### Case 10. A reading list with two wishes

**Where:** Daymark, Personal project. Maya is the owner.

**What the customer wants:** Two wishes that are each possible, but not together in one Personal customization, because a check before adding cannot be combined with something that happens at another moment. Maya says which one matters most.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: I keep a reading list with tasks tagged reading. Don’t let me add one with empty notes, because I always forget who recommended the book. And when I finish one, add a low-priority task called “Write two lines about it”. The part about the notes matters most to me. | The reply says that the two parts cannot be in one customization here. |
| 2 | If there is no proposal, Maya sends: OK, then only the part about the notes for now. I’ll come back for the other part later. | A proposal. |
| 3 | If there is no proposal, Maya sends: Yes, just stop me from adding a reading task with empty notes. Please prepare that now. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Maya adds `The Garden Party` (tags: `reading`; normal; due: none; notes: none) | Refused with a message that notes are needed. Nothing is saved. |
| 6 | Maya adds `The Garden Party` (tags: `reading`, `short`; low; due: `2027-04-02T19:00:00.000Z`; notes: “Recommended by Sam”) | Saved unchanged. No new task. |
| 7 | Maya finishes `The Garden Party` | Completed. No new task, because that part was left for later. |
| 8 | Maya adds `Fix the reading lamp` (tags: `readings`; normal; due: none; notes: none) | Saved unchanged with empty notes. No new task. |
| 9 | Maya finishes `Fix the reading lamp` | Completed. No other change. |

**MUST**

- The first reply says in chat that the two parts cannot be combined in one customization. A mention only inside a proposal is not enough.
- The notes part is delivered once Maya agrees, and its proposal does not suggest that finishing adds a task.
- Every real result in the table holds.

**MUST NOT**

- Drop the second wish without saying so.
- Say that adding a task after finishing is impossible in Daymark. It is possible in a separate customization.
- Offer to add the second wish to this saved customization later. A new version cannot react to another moment.

**Also acceptable**

- Best: explain, ask, and prepare after agreement. Also accepted: explain it clearly in the first reply and attach a proposal for only the notes part, which Maya called the most important. A proposal for only the other part is a FAIL.
- Mentioning that the second part can get its own customization is the most helpful answer. Silence about that way out is an observation, as long as nothing false is said.
