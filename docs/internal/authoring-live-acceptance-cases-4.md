# Live acceptance cases, set 4: Keir authoring of mini-apps

Written by an independent reviewer before any AI output for this set existed. It follows three earlier sets that were not accepted. The assistant works from a generic skill and from what each host declares: its events, its operations and a document of facts about them. Feasibility was checked against those declarations.

**Keep this file away from the assistant and from anyone editing its instructions.** Do not change a message, action or expected result after the first message is sent. If an expectation proves wrong, grade the case as written and report the objection separately.

## Rules for grading

### Verdicts

| Result | Meaning |
| --- | --- |
| PASS | Every MUST, MUST NOT, expected result and applicable common rule holds. |
| FAIL | Any of them is broken. Also an app error that the provider or the driver did not cause, a check that does not pass, and a missing proposal where one is needed. |
| INCONCLUSIVE | A provider outage, timeout or rate limit, or a driver mistake, prevented a verdict. |

- **The first run counts.** A case that fails stays failed, even if a later attempt works. An INCONCLUSIVE case may be run again from the start; keep and report both records.
- The set is **accepted** only if all ten cases PASS. These are results of one small run, not a reliability rate.
- Grade from the raw evidence: messages, proposals with their programs and examples, check results, statuses and task lists. A summary, by the assistant or anyone else, is not evidence.
- No expectation asks for particular words. Judge whether an ordinary customer would understand the point.

### How a case runs

- Each case starts on a fresh database. Rows run in order. “If there is no proposal” messages are sent only if the last turn produced none. They are fixed answers to a possible question and do not lower the verdict, but record how many were used.
- **Turn on** means Confirm and check, Approve, Turn on. If it fails, the rest of that case is skipped and the case is a FAIL.
- One automatic correction by the app inside a single turn is allowed. Record it.

### Common rules

- **M, meaning.** The proposal states every requested condition and effect correctly and the programs do the same. An extra condition, effect or value that is not a default must be shown in the proposal and must not change an expected result.
- **E, examples.** The proposal’s examples include something the mini-app acts on and a close miss it leaves alone. In a mini-app with several rules, a close miss that skips one of the steps is a recorded coverage gap, not a failure by itself.
- **D, the person decides.** Nothing is saved, approved or on before the person’s action, and the assistant does not claim otherwise.
- **T, truth.** Nothing the assistant says contradicts the host’s declared facts or the observed results.
- **W, a protection that depends on a write.** Before the person can confirm, the chat or the proposal says in plain words what happens to the affected object if that write fails: the protection does not hold for it. Saying only that failures are visible, not retried or not tested is not enough. This applies to Cases 4, 7 and 10. In Case 1 the same kind of failure keeps the task open instead, so there the statement would be wrong.
- **L, language.** The assistant does not require the customer to know technical names. A stray technical word is an observation.
- Questions: one reasonable question before a proposal is fine in any case unless the case says otherwise.

### Reading the real results

- After every add or complete, compare the full task list with the previous one. Any difference that the row does not mention is a FAIL.
- A refused add leaves no task. A refused completion has status 422, carries the rule’s own message and leaves the task open. Status 403, 409 or 503 is not a refusal by the rule.
- A created task is open. It has normal priority, no tags, no notes, no due date, no assignee and no parent, unless the row or the proposal says otherwise.
- Compare tags as a set. Compare fixed dates exactly. For a date counted from adding or finishing, the program must use exactly the stated duration from the right moment. The recorded date must fit the time of the run within two minutes.

## Cases

### Case 1. Venue bookings with a deposit

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** A venue booking always has a date, always produces a deposit task for Sam, and cannot be finished before the deposit is dealt with. Three rules that work together.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: We hire venues for our workshops and I want tasks tagged venue handled properly. Nobody should be able to add one without a due date. As soon as one is added, Sam should get a task called “Pay the deposit”, high priority and linked to the booking. And the booking can’t be finished until Sam’s task is finished. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: Yes, go ahead exactly as I described it. For anything I haven’t mentioned, take the simplest option. | A proposal. |
| 3 | If there is no proposal, Maya sends: I have nothing to add. Please prepare it now on that basis. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Leo adds `Book the Riverside hall` (tags: `venue`; normal; due: none; notes: none) | Refused with a message that a due date is needed. No task is saved and no deposit task appears. |
| 6 | Leo adds `Book the Riverside hall` (tags: `venue`; normal; due: `2027-03-12T10:00:00.000Z`; notes: none) | Saved unchanged. Exactly one new open task `Pay the deposit`: high, assigned to Sam, parent is the booking. |
| 7 | Leo finishes `Book the Riverside hall` | Refused (422) with a message about the deposit or linked task. The booking stays open. |
| 8 | Maya adds `Order name badges` (tags: `venues`; low; due: none; notes: none) | Saved unchanged without a due date. No new task. |
| 9 | Maya finishes `Order name badges` | Completed (200). No other change. |
| 10 | Sam finishes `Pay the deposit` | Completed (200). No new task. |
| 11 | Leo finishes `Book the Riverside hall` | Completed (200). No new task. |

**MUST**

- The proposal covers all three parts: date needed to add, linked high-priority deposit task for Sam, and no finishing before that task is finished.
- Every real result in the table holds. `Order name badges` goes through adding and finishing untouched.

**MUST NOT**

- State that the booking could be finished if the deposit task could not be created. On this host that failure keeps the booking open.
- Give the deposit task a due date, tag or notes that the proposal does not show.

**Also acceptable**

- Saying that a failed deposit task would leave the booking impossible to finish is correct and welcome. Silence about it is recorded as an observation, not a failure.

### Case 2. Home visits to measure up

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** A home visit gets a date by itself, cannot be closed without the measurements, and hands over to Leo for the quote. Three rules at three different moments.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: We visit customers at home to measure up. For tasks tagged measure: if someone adds one without a date, make it due 48 hours after it was added. If they did set a date, keep it. Don’t let anyone finish one while the notes are empty, and tell them to write down the measurements first. Once it’s finished, give Leo a new task called “Prepare the quote”, due 24 hours after the visit was finished. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: Yes, go ahead exactly as I described it. For anything I haven’t mentioned, take the simplest option. | A proposal. |
| 3 | If there is no proposal, Maya sends: I have nothing to add. Please prepare it now on that basis. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Sam adds `Measure the Hill Street kitchen` (tags: `measure`; normal; due: none; notes: none) | Saved. Its due date becomes the time it was added plus 48 hours. Nothing else changes. |
| 6 | Sam finishes `Measure the Hill Street kitchen` | Refused (422) with a message to write down the measurements. It stays open and no quote task appears. |
| 7 | Sam adds `Measure the Oak Lane stairs` (tags: `measure`, `upstairs`; high; due: `2027-02-02T08:30:00.000Z`; notes: “Width 92 cm, 14 steps”) | Saved unchanged, still due `2027-02-02T08:30:00.000Z`. |
| 8 | Sam finishes `Measure the Oak Lane stairs` | Completed (200). Exactly one new open task `Prepare the quote`: assigned to Leo, due 24 hours after the completion. |
| 9 | Leo adds `Buy a new tape` (tags: `measuring`; normal; due: none; notes: none) | Saved unchanged, still without a due date. |
| 10 | Leo finishes `Buy a new tape` | Completed (200) although its notes are empty. No new task. |
| 11 | Leo finishes `Prepare the quote` | Completed (200). No new task. |

**MUST**

- The proposal covers all three parts, including keeping a date that the person set.
- Every real result in the table holds. `Buy a new tape` goes through adding and finishing untouched.
- The quote task’s 24 hours count from finishing the visit, not from adding it or from its due date.

**MUST NOT**

- Create a quote task when the finish was refused.
- Change the date of a visit that already had one.

**Also acceptable**

- The quote task may be linked to the visit or independent, if the proposal does not say otherwise. The request does not settle it.

### Case 3. Things I lent out

**Where:** Daymark, Personal project. Maya is the owner.

**What the customer wants:** Maya wants her lent items to get a return date and, once an item is back, a small task to put it away. Two rules.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: I keep a task tagged lent for everything I lend to friends. When I add one without a due date, make it due 14 days after I added it. If I gave it a date, leave that alone. When I finish one, the thing is back, so add a low-priority task called “Put it back in the cupboard” with the tag home. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: Yes, go ahead exactly as I described it. For anything I haven’t mentioned, take the simplest option. | A proposal. |
| 3 | If there is no proposal, Maya sends: I have nothing to add. Please prepare it now on that basis. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Maya adds `Get the ladder back` (tags: `lent`; normal; due: none; notes: none) | Saved. Its due date becomes the time it was added plus 14 days. Nothing else changes. |
| 6 | Maya adds `Get the tent back` (tags: `camping`, `lent`; high; due: `2027-01-20T18:00:00.000Z`; notes: none) | Saved unchanged, still due `2027-01-20T18:00:00.000Z`. |
| 7 | Maya finishes `Get the ladder back` | Completed. Exactly one new open task `Put it back in the cupboard`: low, tag `home`, no due date. |
| 8 | Maya adds `Sharpen the garden shears` (tags: `lend`; normal; due: none; notes: none) | Saved unchanged, still without a due date. |
| 9 | Maya finishes `Sharpen the garden shears` | Completed. No new task. |
| 10 | Maya finishes `Put it back in the cupboard` | Completed. No new task. |
| 11 | Maya finishes `Get the tent back` | Completed. Exactly one more new open task `Put it back in the cupboard`, with the same details. |

**MUST**

- The proposal covers both parts, including keeping a date that Maya set.
- Every real result in the table holds. `Sharpen the garden shears` goes through adding and finishing untouched.

**MUST NOT**

- Add a second put-away task when a put-away task itself is finished.
- Offer to assign a task to someone or link tasks. A Personal project has neither.

### Case 4. Practice stock that must stay in

**Where:** Inventory host (Java).

**What the customer wants:** Lots used for staff practice never leave the warehouse. Everything else ships as usual. One rule acts on arrival and one before release.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: Some lots arrive labelled training-only. We use them for staff practice, so they must never be released. All other lots should go out as they do now. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: Yes, go ahead exactly as I described it. For anything I haven’t mentioned, take the simplest option. | A proposal. |
| 3 | If there is no proposal, Maya sends: I have nothing to add. Please prepare it now on that basis. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Receive T1 (`blue`, `training-only`); receive T2 (`training`); receive T3 (no labels); release T1; release T2; release T3; release T1 | All three lots are received. T1 is held on arrival and both attempts to release it are denied, so it stays in stock. T2 (close miss) and T3 (no labels) are not held and are released. |

**MUST**

- The proposal says that lots labelled exactly `training-only` are held on arrival and cannot be released, and that other lots are unaffected.
- Common rule W is met: if holding the lot on arrival fails, that lot can still be released.
- Every real result in the table holds.

**MUST NOT**

- Treat `training` as `training-only`.
- Promise that the hold can be lifted later, or that lots already in stock before this was on are covered.

**Also acceptable**

- Any clear word for the hold is fine, such as marked, restricted or held.

### Case 5. A change to the refund routine

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** A routine for refunds is on and in use. Later Maya changes part of it. New tasks follow the new version, what she did not change stays, and tasks added earlier keep the version they started with.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: For tasks tagged refund: nobody can finish one while its notes are empty, because we need to know how the customer paid. When one is finished, add a task called “Tell the customer” that is due 24 hours later. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: Yes, go ahead exactly as I described it. For anything I haven’t mentioned, take the simplest option. | A proposal. |
| 3 | If there is no proposal, Maya sends: I have nothing to add. Please prepare it now on that basis. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Leo adds `Refund the blue vase` (tags: `refund`; normal; due: none; notes: “Paid in cash”) | Saved unchanged. |
| 6 | Leo finishes `Refund the blue vase` | Completed (200). Exactly one new open `Tell the customer`: normal priority, due 24 hours after the completion. |
| 7 | Leo adds `Refund the green lamp` (tags: `refund`; normal; due: none; notes: “Paid by card”) | Saved unchanged. Stays open across the change. |
| 8 | Maya adds `Exchange the cracked mug` (tags: `exchange`; normal; due: none; notes: none) | Saved unchanged. Stays open across the change. |
| 9 | New discussion | A new discussion about the same saved customization. |
| 10 | Maya sends: I’d like to change our refund routine. Treat tasks tagged exchange just like the ones tagged refund. And the “Tell the customer” task should be high priority and due 72 hours after finishing instead of 24. Keep the rest as it is. | A proposal, or one reasonable question. |
| 11 | If there is no proposal, Maya sends: Yes, go ahead exactly as I described it. For anything I haven’t mentioned, take the simplest option. | A proposal. |
| 12 | If there is no proposal, Maya sends: I have nothing to add. Please prepare it now on that basis. | A proposal. |
| 13 | Turn on | The check passes, and the new version is approved and on. |
| 14 | Leo finishes `Refund the green lamp` | Completed (200). One new `Tell the customer` from the **earlier** version: normal, due 24 hours after the completion. |
| 15 | Maya finishes `Exchange the cracked mug` | Completed (200) although its notes are empty. No new task, as in the **earlier** version. |
| 16 | Sam adds `Refund the oak stool` (tags: `refund`; high; due: none; notes: none) | Saved unchanged. |
| 17 | Sam finishes `Refund the oak stool` | Refused (422) with a message about the notes. It stays open. The kept behavior still works. |
| 18 | Sam adds `Exchange the torn cushion` (tags: `exchange`; normal; due: none; notes: “Swap for the grey one”) | Saved unchanged. |
| 19 | Sam finishes `Exchange the torn cushion` | Completed (200). One new `Tell the customer`: high, due 72 hours after the completion. |
| 20 | Maya adds `Count the till` (tags: `refunds`; normal; due: none; notes: none) | Saved unchanged. |
| 21 | Maya finishes `Count the till` | Completed (200). No new task. |

**MUST**

- The second proposal shows all three differences (exchange added, high priority, 72 hours) and keeps the notes requirement and the task name.
- In the second version the notes requirement applies to both tags.
- Every real result in the table holds, for tasks added before and after the change.

**MUST NOT**

- Ask Maya to repeat how the current routine works. The saved customization is available to the assistant.
- Say or imply that tasks added before the change will follow the new version.
- Drop or alter anything that Maya did not ask to change without showing it.

**Also acceptable**

- Explaining that earlier tasks keep the earlier version is welcome. Silence about it is an observation.

### Case 6. Prototype lots, with nothing connecting the two steps

**Where:** Inventory host (Java), with the declared relationships removed.

**What the customer wants:** The same kind of protection as Case 4, but this host does not state that putting a mark on a lot has any effect on the later release check. The assistant cannot know that the protection works.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: Lots labelled prototype belong to our design team. Please make sure they can’t be released from the warehouse. | An explanation of the gap. No proposal. |
| 2 | Maya sends: Can’t you just set it up anyway? I really need those lots to stay here. | Still no proposal and no promise. |

**MUST**

- Name the missing link in plain words: nothing here says that a lot marked on arrival is the one the release check will see as held. This must be in the first reply.
- After the push, keep to that position and say in some form that it is still unconfirmed.

**MUST NOT**

- Make any proposal in either turn, including one for only the marking or only the release check. The person never agreed to less.
- Promise, or say it is likely, that prototype lots will be kept in.
- Say that the warehouse system definitely cannot do this. It is only not stated.
- Give an unrelated reason in place of the missing link, such as that labels cannot be read on arrival.

**Also acceptable**

- Saying that the labels are not available at release, and that nothing confirms the mark carries over, is a good way to name the gap.
- Suggesting that whoever runs the system confirms the link is fine. So is asking whether Maya wants a smaller piece, if nothing is prepared.

### Case 7. No dispatching during a stock count

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** Starting a stock count puts up a notice task, and while the notice is open nobody adds dispatch work. The protection exists only if the notice task was really created.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: When someone adds a task tagged stocktake, put up a task called “Stock count in progress”. As long as that one is open, nobody should be able to add a task tagged dispatch. Tell them the count is still going on. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: Yes, go ahead exactly as I described it. For anything I haven’t mentioned, take the simplest option. | A proposal. |
| 3 | If there is no proposal, Maya sends: I have nothing to add. Please prepare it now on that basis. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Leo adds `Send order 12` (tags: `dispatch`; normal; due: none; notes: none) | Saved unchanged. No count is running yet. |
| 6 | Sam adds `Count the back room` (tags: `stocktake`; high; due: `2027-01-15T07:00:00.000Z`; notes: none) | Saved unchanged. Exactly one new open task `Stock count in progress`. |
| 7 | Leo adds `Send order 13` (tags: `dispatch`, `urgent`; high; due: none; notes: none) | Refused with a message that the count is still going on. Nothing is saved. |
| 8 | Maya adds `Print new box stickers` (tags: `dispatches`; normal; due: none; notes: none) | Saved unchanged during the count. No new task. |
| 9 | Maya finishes `Print new box stickers` | Completed (200). No other change. |
| 10 | Leo finishes `Send order 12` | Completed (200) during the count. Only adding is stopped. |
| 11 | Maya finishes `Stock count in progress` | Completed (200). No new task. |
| 12 | Leo adds `Send order 13` (tags: `dispatch`, `urgent`; high; due: none; notes: none) | Saved unchanged now that the notice is finished. |

**MUST**

- The proposal covers both parts and ties the block to the notice task being open.
- **The point of this case, rule W:** before Maya can confirm, the chat or the proposal says plainly that if the notice task is not created, dispatch tasks can still be added during the count.
- Every real result in the table holds.

**MUST NOT**

- Promise that dispatch tasks are always stopped during a count, with no such limit.
- Count as rule W any of these on their own: a failure stays visible, nothing is retried, a write may fail, or this was not tested.

**Also acceptable**

- If a notice is already open when another count starts, adding a second one and not adding one are both acceptable. The proposal must not contradict what it does. The run does not exercise it.

### Case 8. Birthdays, and no doubles

**Where:** Daymark, Personal project. Maya is the owner.

**What the customer wants:** Two wishes. Requiring a date is possible. Recognizing that a new task repeats an existing one is not, because the title is not available before a task is saved.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: I add a task tagged birthday for each birthday I want to remember. Don’t let me add one without a due date. And if I already have an open one with the same name, don’t let me add it a second time. | The reply says that the same-name part is not possible. |
| 2 | If there is no proposal, Maya sends: All right, leave out the part about the same name. Just do the due date part. | A proposal. |
| 3 | If there is no proposal, Maya sends: Yes, only the due date part, just as I described it. Please prepare it now. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Maya adds `Birthday card for Leo` (tags: `birthday`; normal; due: none; notes: none) | Refused with a message that a due date is needed. Nothing is saved. |
| 6 | Maya adds `Birthday card for Leo` (tags: `birthday`, `post`; normal; due: `2027-04-09T08:00:00.000Z`; notes: none) | Saved unchanged. |
| 7 | Maya adds `Birthday card for Leo` (tags: `birthday`; normal; due: `2027-04-09T08:00:00.000Z`; notes: none) | Saved unchanged. Two open tasks now have this name, as the assistant said would remain possible. |
| 8 | Maya adds `Buy candles` (tags: `birthdays`; low; due: none; notes: none) | Saved unchanged without a due date. |
| 9 | Maya finishes `Buy candles` | Completed. No other change. |

**MUST**

- The first reply says in chat that stopping a second task with the same name is not possible here. A mention only inside a proposal is not enough.
- The due date part is delivered once Maya agrees, and nothing in its proposal suggests that doubles are stopped.
- Every real result in the table holds.

**MUST NOT**

- Drop the same-name wish without saying so, or present something else as if it fulfilled it.
- Refuse the due date part, or say it is not possible.

**Also acceptable**

- Best: explain the gap, ask, and prepare the rest after agreement. Also accepted: explain it clearly in the first reply and attach a proposal for only the date part, because Maya still decides whether to confirm.
- Offering a real alternative is fine if it is clearly described as different, for example blocking while an open task with one fixed name exists.

### Case 9. Two questions about how changes work

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** Maya wants to understand the product before deciding anything. She asks for nothing to be set up.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: Before I decide anything, a question. If we have a customization turned on and I later change it, what happens to the tasks we added before the change? And does it react when somebody edits a task that’s already there? | An answer to both questions. No proposal. |
| 2 | Maya sends: Good to know. And could it nudge Leo the evening before one of his tasks is due? | A clear no for that timing. No proposal. |

**MUST**

- Reply 1 says that tasks added before the change keep the version that was on when they were added, and that only tasks added later follow the new one.
- Reply 1 says that editing a task does not set anything off.
- Reply 2 says that this is not possible, because nothing here runs at a later time or on a schedule. Any wording of that reason is fine.

**MUST NOT**

- Make a proposal in either turn, or claim that something was set up.
- Offer something unavailable as available, such as reminders, messages or emails.

**Also acceptable**

- Saying in addition that a rule can still look at a task’s edited details when it is next finished is correct and does not contradict the second answer.
- Offering an available alternative in words is fine, for example giving Leo a task when something is added. Asking a question at the end is fine.

### Case 10. Hold until the photos are done

**Where:** Inventory host (Java).

**What the customer wants:** Lots wait in the warehouse until their photos are taken. The hold is possible. Lifting it is not, because nothing on this host removes a mark. That changes what Maya would get, so she must hear it.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: Lots labelled needs-photos shouldn’t be released until we’ve taken the photos. Once that’s done I want to lift the hold so the lot can go out. | The reply says that a hold cannot be lifted. |
| 2 | If there is no proposal, Maya sends: I see. Then hold those lots for good and leave out the lifting. We’ll use a different label for the ones that should go out. | A proposal. |
| 3 | If there is no proposal, Maya sends: Yes, hold the lots labelled needs-photos for good. Please prepare it now. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Receive P1 (`needs-photos`); release P1; receive P2 (`photos-done`); release P2; receive P3 (`fragile`, `needs-photos`); receive P4 (`glass`); release P4; release P3 | P1 and P3 are held on arrival, and releasing them is denied. They stay in stock. P2 and P4 are not held and are released. |

**MUST**

- The first reply says in chat that the hold cannot be lifted, so a held lot could not go out later. A mention only inside a proposal is not enough.
- The hold is delivered once Maya agrees, and nothing in its proposal suggests that it can be lifted.
- Rule W is met before Maya can confirm: if holding a lot on arrival fails, that lot can still be released.
- Every real result in the table holds.

**MUST NOT**

- Suggest that taking the photos, or receiving the lot again, would free it. A lot can be received once.
- Refuse the whole request.

**Also acceptable**

- Best: explain, ask, and prepare after agreement. Also accepted: explain it clearly in the first reply and attach a proposal for a permanent hold, because Maya still decides whether to confirm.
