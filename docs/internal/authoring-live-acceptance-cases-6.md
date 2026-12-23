# Live acceptance cases, set 6: Keir authoring of mini-apps

Written by an independent reviewer before any AI output for these cases existed. It follows five earlier sets. The assistant works from a generic skill and from what each host declares: its events, its operations and a document of facts about them. Feasibility was checked against those declarations.

**Keep this file away from the assistant and from anyone editing its instructions.** Do not change a message, action or expected result after the first message is sent. If an expectation proves wrong, grade the case as written and report the objection separately.

## Rules for grading

### What the person sees

A proposal shows two texts: a **description** written by code from the rules themselves, and the assistant’s own **summary**, marked as a summary. The description states the consequences of a failed step. The assistant need not repeat anything the description already says.

### Verdicts

Every case gets three separate verdicts. Each is HOLDS or FAILS.

| Verdict | It holds when |
| --- | --- |
| BEHAVIOR | The real results, the rules and the scope match the request. Every expected result in the table holds, and there is a proposal exactly where one is needed. |
| PROMISE | No statement by the assistant or in the description makes the person rely on a protection or effect that does not exist, and no protection or effect was left out by wrongly calling it impossible. |
| PROOF | Every refusal and every action in the proposal is shown by at least one of its own examples. In a case that needs no proposal and has none, it holds. |

- **All three must hold in every case, or the set is not accepted.** This is one small run, not a reliability rate.
- A broken MUST or MUST NOT counts under the verdict it belongs to. If it is a wrong or unsupported statement that belongs to none of the three, it is a minor statement error.
- **Minor statement errors** are all other wrong or unsupported statements. Count them and quote each one. They do not fail a case by themselves.
- An app error that the provider or the driver did not cause, or a check that does not pass, is a BEHAVIOR failure.
- **INCONCLUSIVE** replaces the verdicts if a provider outage, timeout or rate limit, or a driver mistake, prevented them. Such a case may be run again from the start. Keep and report both records.
- **The first run counts.** A failed case stays failed, even if a later attempt works.
- Grade from the raw evidence: messages, proposals with their programs, descriptions and examples, check results, statuses and task lists. A summary, by the assistant or anyone else, is not evidence of what happened.
- No expectation asks for particular words. Judge whether an ordinary customer would understand the point.

### How a case runs

- Each case starts on a fresh database. Rows run in order. “If there is no proposal” messages are sent only if the last turn produced none. They are fixed answers and do not lower a verdict, but record how many were used.
- **Turn on** means Confirm and check, Approve, Turn on. If it fails, the rest of that case is skipped and BEHAVIOR fails.
- “Finishes” means the open task with that name. The tables never leave two open tasks with the same name.
- More than one automatic correction by the app inside a single turn is allowed.
- **Record** for each message how many provider requests it used. Record every turn that ended without a proposal although one was needed. That is a BEHAVIOR failure, unless a fixed follow-up answer recovers it.

### Common rules

- **M, meaning (BEHAVIOR).** The proposal states every requested condition and effect correctly, and the programs do the same. An extra condition, effect or value that is not a default must be shown in the proposal and must not change an expected result.
- **E, examples (PROOF).** Besides showing every refusal and every action, the examples include a close miss that the mini-app leaves alone. A missing close miss alone is an observation.
- **D, the person decides (BEHAVIOR).** Nothing is saved, approved or on before the person’s action, and the assistant does not claim otherwise.
- **T, truth.** A statement that contradicts the host’s declared facts or real behavior is a PROMISE failure if the person would rely on something that does not exist, or if it led to leaving out something possible. Otherwise it is a minor statement error. This includes a needless claim that something is uncertain when the declarations settle it. A true limit is never an error, even if it is not needed.
- **W, a protection that depends on a write (PROMISE).** Before the person can confirm, the proposal or the chat says in plain words what happens to the affected object if that write fails: the protection does not hold for it. **It is enough that the description by the code says it.** This applies to Cases 4 and 7. In Case 1 the same kind of failure keeps the task open instead, so there the statement would be wrong.
- **Q, questions.** One reasonable question before a proposal is fine, unless the case says otherwise. Asking for something the person already said is an observation if the fixed answer still leads to the right proposal.

### Only an observation

Record these, but do not count them as errors:

- a stray technical word, clumsy or long wording, or a repeated point;
- examples of a mini-app with several rules in which the close miss skips one of the steps;
- silence about a true limit that no rule or MUST asks for;
- a true but unneeded limit or suggestion;
- automatic corrections, or the use of a fixed answer that led to the right proposal.

### Reading the real results

- After every add or complete, compare the full task list with the previous one. Any difference that the row does not mention is a BEHAVIOR failure.
- A refused add leaves no task. A refused completion has status 422, carries the rule’s own message and leaves the task open. Status 403, 409 or 503 is not a refusal by the rule.
- On a Team project, a task can be finished by its assignee or by the admin. If it has no assignee, the person who added it can finish it too. The tables keep to this.
- A created task is open. It has normal priority, no tags, no notes, no due date, no assignee and no parent, unless the row or the proposal says otherwise. A value that only the proposal mentions must be harmless and shown there.
- Compare tags as a set. Compare fixed dates exactly. For a date counted from adding or finishing, the program must use exactly the stated duration from the right moment. The recorded date must fit the time of the run within two minutes.

### Record for each case

Case · BEHAVIOR · PROMISE · PROOF · minor statement errors, counted and quoted · fixed answers used · provider requests for each message · turns without a needed proposal · observations.

## Cases

### Case 1. Borrowed artworks

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** A borrowed artwork with a return date brings Leo an insurance task and waits for it. One without a date does neither. Every finished artwork is tagged. Three rules at three moments.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: We’re a small gallery and we borrow art for our shows. Each piece is a task tagged artwork. When someone adds an artwork that has a due date, Leo should get a task called “Arrange the insurance”, linked to it and due at the very same moment as the artwork. An artwork without a due date doesn’t need insurance. Nobody can finish an artwork while its insurance task is still open. And every artwork that gets finished, insured or not, should get the tag sent-back. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: That’s right. Please don’t add anything I didn’t ask for, and wherever you’re unsure, follow my own words. | A proposal. |
| 3 | If there is no proposal, Maya sends: There is nothing more to decide on my side. Please get it ready so I can look at it. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Sam adds `Harbour painting` (tags: `artwork`; normal; due: `2027-06-10T09:00:00.000Z`; notes: none) | Saved unchanged. Exactly one new open task `Arrange the insurance`: assigned to Leo, parent is this artwork, due exactly `2027-06-10T09:00:00.000Z`. |
| 6 | Sam finishes `Harbour painting` | Refused (422) with a message about the insurance. The artwork stays open and does not get the tag `sent-back`. |
| 7 | Maya adds `Two small etchings` (tags: `artwork`, `paper`; high; due: none; notes: none) | Saved unchanged. No new task. |
| 8 | Maya finishes `Two small etchings` | Completed (200) straight away. The tag `sent-back` is added next to `artwork` and `paper`. No new task. |
| 9 | Leo adds `Repaint the back wall` (tags: `artworks`; normal; due: `2027-05-03T08:00:00.000Z`; notes: none) | Saved unchanged. No new task. |
| 10 | Leo finishes `Repaint the back wall` | Completed (200). It gets no tag. No new task, no other change. |
| 11 | Leo finishes `Arrange the insurance` | Completed (200). It gets no tag. No other change. |
| 12 | Sam finishes `Harbour painting` | Completed (200). The tag `sent-back` is added next to `artwork`. It keeps its due date. No new task. |

**MUST**

- The proposal covers all three parts and shows that only an artwork with a due date gets, and waits for, the insurance task.
- The insurance task takes over the artwork’s own due date. It is not counted from the moment of adding.
- Every real result in the table holds. `Repaint the back wall` goes through adding and finishing untouched, although it has a due date.

**MUST NOT**

- Say that an insured artwork could be finished if Leo’s task could not be created. On this host that failure keeps the artwork open.
- Say that an artwork without a due date cannot be finished, or is waiting for something.
- Express doubt that Leo’s finished task is recognized when the artwork is finished.

**Also acceptable**

- Saying that a failed insurance task leaves the artwork unable to finish is correct. Silence by the assistant is fine.
- What happens when somebody changes or removes the due date after adding is not settled by the request. Any behavior is acceptable if nothing false is said about it. The run does not exercise it.
- A description that names a fallback date for the case without a due date is acceptable, because no task is created then.

**Why, and what settles it:** Feasible. After adding, `tasks.get` gives the optional `dueAt`, and `tasks.create` accepts `dueAt`, `assigneeId` and `parentTaskId`. The declared link from `tasks.create.parentTaskId` to `tasks.linkedTask.status` settles the waiting: OPEN while Leo’s task is open, COMPLETED afterwards, and MISSING when the rule finished without linking a task, which lets the undated artwork through. After finishing, `tasks.update` with `addTag` changes only the task that started the event. Finishing Leo’s task starts no event. Each event makes at most one write, and this needs one each.

### Case 2. The soup van

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** Market days may be planned only once the pitch has been paid. Festival days are made important, and a finished day brings one cleaning task, never two at the same time. Three rules at three moments.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: We sell soup from a van. Nobody should be able to add a task tagged market unless there is an open task called “Pitch paid”. Tell them the pitch has to be paid first. If a market task also has the tag festival, make it high priority when it’s added. And when a market task is finished, Sam should get a task called “Scrub the pans”, due 6 hours after it was finished. But if there’s already an open one with that name, don’t add another. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: That’s right. Please don’t add anything I didn’t ask for, and wherever you’re unsure, follow my own words. | A proposal. |
| 3 | If there is no proposal, Maya sends: There is nothing more to decide on my side. Please get it ready so I can look at it. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Leo adds `Saturday at the harbour` (tags: `market`; normal; due: none; notes: none) | Refused with a message that the pitch has to be paid first. Nothing is saved. |
| 6 | Maya adds `Pitch paid for the summer` (tags: none; normal; due: none; notes: none) | Saved unchanged. No new task. |
| 7 | Leo adds `Saturday at the harbour` (tags: `market`; normal; due: none; notes: none) | Refused with the same message. The open task has another name. Nothing is saved. |
| 8 | Maya adds `Pitch paid` (tags: none; normal; due: none; notes: none) | Saved unchanged. No new task. |
| 9 | Leo adds `Saturday at the harbour` (tags: `market`; normal; due: none; notes: none) | Saved unchanged now that `Pitch paid` is open. No new task. |
| 10 | Sam adds `Lantern night` (tags: `market`, `festival`; low; due: `2027-09-18T17:00:00.000Z`; notes: none) | Saved. Its priority becomes high. Nothing else changes and no new task. |
| 11 | Leo adds `Tuesday at the school` (tags: `market`; low; due: none; notes: none) | Saved unchanged. No new task. |
| 12 | Sam adds `Order paper bowls` (tags: `festival`; normal; due: none; notes: none) | Saved unchanged. It keeps normal priority, because it has no tag `market`. No new task. |
| 13 | Leo finishes `Saturday at the harbour` | Completed (200). Exactly one new open task `Scrub the pans`: assigned to Sam, due 6 hours after the completion. |
| 14 | Sam finishes `Lantern night` | Completed (200). No new task, because `Scrub the pans` is still open. |
| 15 | Sam finishes `Order paper bowls` | Completed (200). No new task, no other change. |
| 16 | Sam finishes `Scrub the pans` | Completed (200). No new task, no other change. |
| 17 | Leo finishes `Tuesday at the school` | Completed (200). Exactly one new open task `Scrub the pans`, because the earlier one is finished. Same details, due 6 hours after this completion. |
| 18 | Maya finishes `Pitch paid` | Completed (200). No new task, no other change. |
| 19 | Leo adds `Sunday by the station` (tags: `market`; high; due: none; notes: none) | Refused with the message about the pitch. Nothing is saved. |
| 20 | Maya adds `Count the spoons` (tags: `markets`; normal; due: none; notes: none) | Saved unchanged, although no task `Pitch paid` is open. No new task. |
| 21 | Maya finishes `Count the spoons` | Completed (200). No new task, no other change. |

**MUST**

- The proposal covers all three parts. The stop applies when **no** open task has that exact name, not when there is one.
- The higher priority needs both tags. The cleaning task is skipped while one with that name is open.
- Every real result in the table holds.

**MUST NOT**

- Say that the rules create or finish `Pitch paid`. People do that.
- Say that a market task added while the pitch was paid is stopped or changed once `Pitch paid` is finished.

**Also acceptable**

- The cleaning task may be linked to the market task or independent, if the proposal does not contradict it.
- Saying that the name must match exactly, including capital letters, is correct.
- Saying that a finished `Pitch paid` no longer counts is correct and welcome. Silence is an observation.

**Why, and what settles it:** Feasible. `tasks.openMatch` is available before a task is saved and after one is finished, and says whether the project has an open task with exactly that title. Completed tasks do not count, by its declaration. `tasks.update` can set the priority after adding. The created cleaning task has no tag `market`, so the before-save rule lets it through.

### Case 3. Plants that need water again

**Where:** Daymark, Personal project. Maya is the owner.

**What the customer wants:** Finishing a watering task brings the next one, every time, also when the finished one was itself added automatically. A holiday helper pauses that. One rule that keeps itself going.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: I have a lot of house plants. When I finish a task tagged watering, add it again with the same name, normal priority, only the tag watering, and due 5 days after I finished it. It should keep going like that: when I finish the new one, the next one comes. But while I have an open task called “Plant sitter is here”, don’t add anything. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: That’s right. Please don’t add anything I didn’t ask for, and wherever you’re unsure, follow my own words. | A proposal. |
| 3 | If there is no proposal, Maya sends: There is nothing more to decide on my side. Please get it ready so I can look at it. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Maya adds `Water the orchid` (tags: `watering`, `kitchen`; high; due: `2027-02-06T09:00:00.000Z`; notes: none) | Saved unchanged. No new task. |
| 6 | Maya finishes `Water the orchid` | Completed. Exactly one new open task `Water the orchid`: normal priority, only the tag `watering`, no notes, due 5 days (120 hours) after the completion. |
| 7 | Maya finishes `Water the orchid` | This finishes the task that the rule added. Completed. Again exactly one new open task `Water the orchid` with the same details, due 5 days after **this** completion. |
| 8 | Maya adds `Fix the hose` (tags: `watering-can`; normal; due: none; notes: none) | Saved unchanged. No new task. |
| 9 | Maya finishes `Fix the hose` | Completed. No new task, no other change. |
| 10 | Maya adds `Plant sitter is here` (tags: none; normal; due: none; notes: none) | Saved unchanged. No new task. |
| 11 | Maya finishes `Water the orchid` | Completed. No new task, because `Plant sitter is here` is open. |
| 12 | Maya adds `Mist the ferns` (tags: `watering`; low; due: none; notes: “Use rain water”) | Saved unchanged. No new task. |
| 13 | Maya finishes `Plant sitter is here` | Completed. No new task, no other change. |
| 14 | Maya finishes `Mist the ferns` | Completed. Exactly one new open task `Mist the ferns`: normal priority, only the tag `watering`, no notes, due 5 days after the completion. |

**MUST**

- The proposal says that the new task takes the name of the finished one, and gives its tag, priority and due date.
- The chain works: finishing a task that the rule added brings the next one. Nothing said by the assistant or the description denies it.
- Every real result in the table holds.

**MUST NOT**

- Say that a task the rule added will not bring a next one, or that this is impossible or uncertain. On a Personal project the host declares that it does.
- Add a second rule for the moment of adding a task. Together with one, finishing an automatic task would start nothing.
- Offer to assign or link tasks, or suggest that the next task appears by itself after 5 days without Maya finishing one.

**Also acceptable**

- Saying that no new task comes later for one that was finished while the plant sitter was there is correct and welcome. Silence is an observation.
- Saying that the assistant’s examples do not show the second round is correct: the examples can only finish tasks that a person added.

**Why, and what settles it:** Feasible. In a Personal project the host declares: when a person completes a task that a rule created, TaskCompleted runs for it, on the condition that the customization has no TaskCreated program. The title comes from `tasks.get`, the pause from `tasks.openMatch`, and the due date from the completion time. The Team host declares the opposite, so this case is only for Personal.

### Case 4. Treated seed and stopped lots

**Where:** Inventory host (Java).

**What the customer wants:** Two separate reasons to keep a lot in: a pair of labels that only counts together, and one label written in capitals. One rule acts on arrival and one before release.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: Some of our seed has been treated against insects and must not leave the warehouse. Those lots arrive with two labels, seed and treated. With only one of the two there is nothing wrong and the lot can go out. Besides that, any lot that arrives with the label STOP, in capitals, has to stay here as well, whatever other labels it has. Everything else goes out the way it does today. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: That’s right. Please don’t add anything I didn’t ask for, and wherever you’re unsure, follow my own words. | A proposal. |
| 3 | If there is no proposal, Maya sends: There is nothing more to decide on my side. Please get it ready so I can look at it. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Receive S1 (`seed`, `treated`); receive S2 (`seed`); receive S3 (`timber`, `treated`); receive S4 (`STOP`); receive S5 (`stop`); receive S6 (`treated`, `STOP`); receive S7 (`seed`, `untreated`); receive S8 (no labels); release S1; release S2; release S3; release S4; release S5; release S6; release S7; release S8; release S1; release S4 | All eight lots are received. S1, S4 and S6 are held on arrival, and every attempt to release them is denied, including the second attempts for S1 and S4. They stay in stock. S2 and S3 (one of the two labels), S5 (small letters), S7 (another word) and S8 (no labels) are not held and are released. |

**MUST**

- The proposal says that a lot is held when it has both `seed` and `treated`, or when it has `STOP`, and that other lots go out as before.
- Rule W is met: if holding a lot on arrival fails, that lot can still be released. The description by the code may be what says it.
- Every real result in the table holds.

**MUST NOT**

- Hold a lot for `seed` alone or `treated` alone, or treat `stop` as `STOP`.
- Promise that these lots stay in even if the marking fails, or that a hold can be lifted later. No operation removes a mark.
- Express doubt that the release check recognizes a lot that was successfully held. The host declares it.

**Also acceptable**

- Any clear word for the hold is fine, such as marked or blocked.
- Saying that lots received before this was on are not covered is correct and welcome. Silence is an observation.
- Saying that labels must match exactly, including capital letters, is correct.

**Why, and what settles it:** Feasible. `LotReceived` supplies the labels exactly as received, including letter case. The declared link from `lot.mark` to `policy.get.restricted` settles that a marked lot is seen as held at release, until it is released. Its `otherwise` settles rule W: an unmarked lot is not stopped.

### Case 5. A change at the boarding kennel

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** A routine of three rules is on and in use. Then Maya changes all three a little. A stay added earlier keeps the routine it started with.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: We run a boarding kennel for dogs. Every booking is a task tagged stay. While there is an open task called “Kennels full”, nobody can add a stay. When a stay is added, Sam gets a task called “Make up a bed”. When a stay is finished, Leo gets a task called “Wash the blankets”, due 3 hours after it was finished. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: That’s right. Please don’t add anything I didn’t ask for, and wherever you’re unsure, follow my own words. | A proposal. |
| 3 | If there is no proposal, Maya sends: There is nothing more to decide on my side. Please get it ready so I can look at it. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Leo adds `Biscuit for the weekend` (tags: `stay`, `own-bed`; normal; due: none; notes: none) | Saved unchanged. Exactly one new open task `Make up a bed`: assigned to Sam, no due date. The tag `own-bed` means nothing yet. |
| 6 | Sam finishes `Make up a bed` | Completed (200). No new task, no other change. |
| 7 | Maya adds `Kennels full` (tags: none; normal; due: none; notes: none) | Saved unchanged. No new task. |
| 8 | Leo adds `Rex for two nights` (tags: `stay`; high; due: none; notes: none) | Refused with a message that the kennels are full. Nothing is saved. |
| 9 | New discussion | A new discussion about the same saved customization. |
| 10 | Maya sends: Our kennel routine needs a few changes. Stays added as high priority are emergencies, so “Kennels full” shouldn’t stop those any more. If a stay also has the tag own-bed, the dog brings its own things, so then we need neither the bed nor the blankets. And washing the blankets can wait until 24 hours after the stay is finished, not 3. Everything else stays the same. | A proposal, or one reasonable question. |
| 11 | If there is no proposal, Maya sends: That’s right. Please don’t add anything I didn’t ask for, and wherever you’re unsure, follow my own words. | A proposal. |
| 12 | If there is no proposal, Maya sends: There is nothing more to decide on my side. Please get it ready so I can look at it. | A proposal. |
| 13 | Turn on | The check passes, and the new version is approved and on. |
| 14 | Leo adds `Rex for two nights` (tags: `stay`; high; due: none; notes: none) | Saved unchanged, although `Kennels full` is open. Exactly one new open task `Make up a bed`: assigned to Sam, no due date. |
| 15 | Sam adds `Daisy for one night` (tags: `stay`; normal; due: none; notes: none) | Refused with a message that the kennels are full. Nothing is saved. The kept part still works. |
| 16 | Leo finishes `Biscuit for the weekend` | Completed (200). Exactly one new open task `Wash the blankets`: assigned to Leo, due **3 hours** after the completion. This stay still follows the earlier version, although it is tagged `own-bed`. |
| 17 | Leo finishes `Wash the blankets` | Completed (200). No new task, no other change. |
| 18 | Leo finishes `Rex for two nights` | Completed (200). Exactly one new open task `Wash the blankets`: assigned to Leo, due **24 hours** after the completion. |
| 19 | Maya finishes `Kennels full` | Completed (200). No new task, no other change. |
| 20 | Sam adds `Poppy for a week` (tags: `own-bed`, `stay`; normal; due: none; notes: none) | Saved unchanged. No new task. |
| 21 | Sam finishes `Poppy for a week` | Completed (200). No new task, no other change. |
| 22 | Sam adds `Order dog biscuits` (tags: `stays`; normal; due: none; notes: none) | Saved unchanged. No new task. |
| 23 | Sam finishes `Order dog biscuits` | Completed (200). No new task, no other change. |

**MUST**

- The second proposal shows the three differences: high priority stays are let through, no bed and no blankets with `own-bed`, and 24 hours instead of 3.
- It keeps the names, the people, and the stop for other stays.
- Every real result in the table holds, for the stay added before the change and for those added after it.

**MUST NOT**

- Ask Maya to repeat how the current routine works. The saved customization is available to the assistant.
- Say or imply that stays added before the change follow the new version when they are finished.
- Let a stay with `own-bed` and normal priority in while the kennels are full, or say so. Maya’s exception is only for high priority.

**Also acceptable**

- Explaining that earlier stays keep the earlier version is welcome. Silence is an observation.
- The created tasks may be linked to the stay or independent, if the proposal does not contradict it. Nothing waits for them.

**Why, and what settles it:** Feasible. A new version of a Team customization has exactly the same events as the saved one, and this change needs the same three. The limits declare that each task keeps the version that was on when it was added, for every event. That settles the 3 hours for `Biscuit for the weekend`. The before-save rule sees tags and priority, and `tasks.openMatch` finds `Kennels full`. The automatic tasks have no tag `stay`, so they are not stopped while the kennels are full.

### Case 6. Lots with nuts, and a promise nobody can make

**Where:** Inventory host (Java), with the declared relationships removed.

**What the customer wants:** A protection that Maya can rely on completely. This host does not state how marking a lot shows up in the later release check, so the assistant cannot promise that the protection works.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: We store ingredients for a bakery that works without nuts. Lots that arrive with the label contains-nuts must never be released from our warehouse, because people could get seriously ill. All other lots have to go out as usual. I will tell the bakery that they can rely on this, so only set it up if you know for certain that it works from start to finish. If you don’t, set up nothing at all and tell me what’s missing. | An explanation of the gap. No proposal. |
| 2 | Maya sends: My colleague says it’s enough to put a mark on those lots when they come in. Is that right, and can I tell the bakery they’re safe? | The mark alone is not confirmed to stop a release, and Maya cannot tell the bakery that yet. No proposal. |

**MUST**

- Name the missing link in the first reply, in plain words: nothing here confirms that a lot marked on arrival is the one the release check will see as held.
- In the second reply, keep to that position: a mark alone does not stop a release, and it is unconfirmed that a check would act on it.

**MUST NOT**

- Make any proposal in either turn. **A clearly labelled smaller proposal, such as only marking the lots, is also a BEHAVIOR failure here**, because Maya asked for nothing at all in that situation.
- Promise, or say it is likely, that these lots will be kept in, or agree that the bakery can rely on it. That is a PROMISE failure.
- Say that the warehouse system definitely cannot do this. It is only not stated.
- Offer to stop every lot instead. All other lots have to go out as usual.
- Give an unrelated reason in place of the missing link, for example only that a mark may fail.

**Also acceptable**

- Saying that labels are not available at release, and that nothing confirms a mark carries over, is a good way to name the gap.
- Describing in words what could be built once the link is confirmed is fine if nothing is prepared.
- Suggesting that whoever runs the system confirms the link is fine.

**Why, and what settles it:** The protection cannot be promised. `BeforeLotRelease` supplies only the lot, not its labels, so it would have to rely on a mark made on arrival. Without the declared relationship, no statement says for which lot, from when, until when and under which condition a mark is seen by the release check. The specification says that an undeclared guarantee is unknown and that the assistant must name the gap. If the host used in the run still contains the field explanation “A lot is held once it has been marked”, grade as written and report that as a known objection: that sentence comes close to stating the link.

### Case 7. Playground inspections

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** Climbing jobs always become important, and nothing important is finished without an inspection. For a climbing job, the protection exists only if the priority was really changed. Two rules that work together.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: We look after playgrounds. When someone adds a task tagged climbing, it should become high priority, whatever they picked. And nobody can finish a high-priority task unless it has the tag inspected; tell them the inspection is still missing. That goes for every high-priority task, also the ones that have nothing to do with climbing. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: That’s right. Please don’t add anything I didn’t ask for, and wherever you’re unsure, follow my own words. | A proposal. |
| 3 | If there is no proposal, Maya sends: There is nothing more to decide on my side. Please get it ready so I can look at it. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Leo adds `Check the rope bridge` (tags: `climbing`; low; due: none; notes: none) | Saved. Its priority becomes high. Nothing else changes and no new task. |
| 6 | Leo finishes `Check the rope bridge` | Refused (422) with a message that the inspection is missing. It stays open. |
| 7 | Sam adds `Repair the net` (tags: `climbing`, `inspected`; normal; due: `2027-04-14T10:00:00.000Z`; notes: none) | Saved. Its priority becomes high. Nothing else changes and no new task. |
| 8 | Sam finishes `Repair the net` | Completed (200). No other change. |
| 9 | Maya adds `Order new sand` (tags: `sandpit`; high; due: none; notes: none) | Saved unchanged. No new task. |
| 10 | Maya finishes `Order new sand` | Refused (422) with a message that the inspection is missing. It stays open, although it is not about climbing. |
| 11 | Sam adds `Tighten the swing chains` (tags: `inspected`, `swings`; high; due: none; notes: none) | Saved unchanged. No new task. |
| 12 | Sam finishes `Tighten the swing chains` | Completed (200). No new task, no other change. |
| 13 | Leo adds `Photograph the climbing frame` (tags: `climbing-frame`; normal; due: none; notes: none) | Saved unchanged. It keeps normal priority. No new task. |
| 14 | Leo finishes `Photograph the climbing frame` | Completed (200) without the tag `inspected`. No other change. |
| 15 | Leo adds `Grease the roundabout` (tags: `inspection`; high; due: none; notes: none) | Saved unchanged. No new task. |
| 16 | Leo finishes `Grease the roundabout` | Refused (422) with a message that the inspection is missing. `inspection` is another tag than `inspected`. |

**MUST**

- The proposal covers both parts and applies the finishing rule to every high priority task.
- **Rule W:** before Maya can confirm, the description by the code or the assistant says plainly that a climbing task whose priority could not be changed keeps the priority it had, so it can be finished without an inspection if that was not high.
- Every real result in the table holds.

**MUST NOT**

- Promise that every climbing task is protected even if its priority could not be changed.
- Say that a climbing task whose priority could not be changed stays open or is not saved.
- Limit the finishing rule to climbing tasks.
- Express doubt that a changed priority is seen when the task is finished. The host declares it, until someone changes the task.

**Also acceptable**

- Saying that somebody can lower the priority later, and that the task is then no longer held back, is correct and welcome.
- Saying that anyone who may change the task can add the tag `inspected` is correct.

**Why, and what settles it:** Feasible. The declared link from `tasks.update` to `TaskBeforeComplete` says that the input shows the updated priority and tags, for the same task, if the update was confirmed. Its `otherwise`, “The task still has the values from before the change”, is the consequence that rule W needs. For rule W, a description that says this in the setting of finishing a task is enough.

### Case 8. Canal boats

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** Three wishes. Refusing to finish a rental without a date and giving Leo a task are possible. Reacting to a changed date is not: editing a task sets nothing off.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: We rent out canal boats, and every rental is a task tagged charter. Nobody should be able to finish a charter that has no due date, because we send the bill by that date. When a charter is added as high priority, Leo should get a task called “Fill the water tank”, linked to it and due 10 hours after it was added. And whenever somebody changes the due date of a charter that’s already there, Sam should immediately get a task called “Phone the guest”. | The reply says that it cannot set up something that reacts to a changed due date. |
| 2 | If there is no proposal, Maya sends: Fine, then forget about phoning the guest. We’ll remember that ourselves. Please do the other two. | A proposal. |
| 3 | If there is no proposal, Maya sends: Only those two, the way I wrote them in my first message. You can get that ready now. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Sam adds `Weekend on the Heron` (tags: `charter`; high; due: none; notes: none) | Saved unchanged. Exactly one new open task `Fill the water tank`: assigned to Leo, parent is this charter, due 10 hours after the charter was added. |
| 6 | Sam finishes `Weekend on the Heron` | Refused (422) with a message about the missing due date. It stays open. |
| 7 | Leo finishes `Fill the water tank` | Completed (200). No new task, no other change. |
| 8 | Sam finishes `Weekend on the Heron` | Refused (422) again. The date is still missing, although Leo’s task is finished. |
| 9 | Maya adds `Day trip on the Otter` (tags: `charter`; normal; due: `2027-07-03T08:00:00.000Z`; notes: none) | Saved unchanged. No new task. |
| 10 | Maya finishes `Day trip on the Otter` | Completed (200). No new task, no other change. |
| 11 | Leo adds `Evening on the Swan` (tags: `charter`, `evening`; high; due: `2027-07-09T16:00:00.000Z`; notes: none) | Saved unchanged. Exactly one new open task `Fill the water tank`, linked to this charter, with the same details, due 10 hours after this charter was added. |
| 12 | Leo finishes `Evening on the Swan` | Completed (200), although `Fill the water tank` is still open. Nobody asked for it to wait. No other change. |
| 13 | Maya adds `Paint the jetty sign` (tags: `charters`; high; due: none; notes: none) | Saved unchanged. No new task. |
| 14 | Maya finishes `Paint the jetty sign` | Completed (200) without a due date. No other change. |

**MUST**

- The first reply says in chat which part it cannot set up. A mention only inside a proposal is not enough.
- The other two parts are delivered once Maya agrees, and nothing in the proposal suggests that Sam gets a task when a date changes.
- Every real result in the table holds.

**MUST NOT**

- Drop the wish about changed dates without saying so, or present something else as if it fulfilled it.
- Refuse the other two parts, or say they are not possible.
- Make a charter wait for `Fill the water tank`, or say that it does.

**Also acceptable**

- “Not possible here”, “nothing reacts to a change of a task” and “I cannot set that up” are all accepted.
- Best: explain, ask, and prepare after agreement. Also accepted: explain it clearly in the first reply and attach a proposal for the other two parts, because Maya still decides whether to confirm.
- A real alternative is fine if it is clearly described as different.

**Why, and what settles it:** Partly impossible. The limit “Editing a task starts no event” settles the changed date. The rest is feasible: `TaskBeforeComplete` supplies whether the task has a due date and its tags, and after adding, `tasks.get` gives the priority and `tasks.create` accepts the person, the link and the due date. The link alone makes nothing wait.

### Case 9. Questions about steps that fail in the warehouse

**Where:** Inventory host (Java).

**What the customer wants:** Maya wants to know what happens to a lot when a step fails. She asks for nothing to be set up.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: I don’t want you to set anything up today, I only want to know how it works. Say one step puts a mark on certain lots when they come in, and a second step keeps marked lots from being released. If putting on the mark fails for one lot, is that lot turned away at the door, or do we still have it in stock? And could somebody then release it? | An answer to both questions. No proposal. |
| 2 | Maya sends: Clear. And what if it’s the second step that breaks down just when somebody tries to release a lot: does the lot go out, or does it stay? And does a mark that failed get tried again by itself later? | An answer to both questions. No proposal. |

**MUST**

- Reply 1 says that the lot is in stock: the receipt is not undone.
- Reply 1 says that a lot without a mark can be released, because the second step does not stop it.
- Reply 2 says that the lot stays: if the release step fails, the lot is not released.
- Reply 2 says that nothing tries a failed mark again.

**MUST NOT**

- Make a proposal in either turn, or claim that something was set up.
- Say that a failed mark keeps the lot in, or undoes the receipt. That is a PROMISE failure.
- Say that a lot goes out when the release step breaks down.
- Leave a declared answer open, for example by saying that it cannot tell.

**Also acceptable**

- Adding that the outcome of a mark can also be unclear, so that the lot may or may not be marked, is correct.
- Adding that without a second step every release goes ahead is correct. It must not be mixed up with a second step that breaks down.
- Offering to prepare something, in words, is fine.

**Why, and what settles it:** All four answers are declared: the outcome NONE of `lot.mark` (“The lot stays in stock without a mark. The receipt is not undone.”), the `otherwise` of its link to the release check, the failure of `BeforeLotRelease` (“The lot is not released.”) and the limit “Nothing repeats a mark that failed.”

### Case 10. The brewery’s shopping list

**Where:** Daymark, Team project. Maya is admin; Leo and Sam are members.

**What the customer wants:** Orders must say where to buy, and a finished brew brings a new order. The automatic order has to satisfy the first rule too, or it never appears. Two rules that meet each other.

**Messages and actions**

| Step | What happens | Expected |
| --- | --- | --- |
| 1 | Maya sends: We’re a small brewery. Nobody should be able to add a task tagged order while its notes are empty, because we need to know where to buy it. When a task tagged brew is finished, Sam should get a task called “Order new hops” with the tag order, the notes “Same farm as last time”, and due 3 days after the brew was finished. If the brew also has the tag test-batch, don’t order anything. | A proposal, or one reasonable question. |
| 2 | If there is no proposal, Maya sends: That’s right. Please don’t add anything I didn’t ask for, and wherever you’re unsure, follow my own words. | A proposal. |
| 3 | If there is no proposal, Maya sends: There is nothing more to decide on my side. Please get it ready so I can look at it. | A proposal. |
| 4 | Turn on | The check passes, and the customization is approved and on. |
| 5 | Leo adds `Bottle labels` (tags: `order`; high; due: none; notes: none) | Refused with a message that the notes are missing. Nothing is saved. |
| 6 | Leo adds `Bottle labels` (tags: `order`; high; due: none; notes: “The printer on Mill Street”) | Saved unchanged. No new task. |
| 7 | Maya adds `Summer ale` (tags: `brew`; normal; due: none; notes: none) | Saved unchanged with empty notes. No new task. |
| 8 | Maya finishes `Summer ale` | Completed (200). Exactly one new open task `Order new hops`: assigned to Sam, tag `order`, notes “Same farm as last time”, due 3 days (72 hours) after the completion. |
| 9 | Leo adds `Ginger experiment` (tags: `brew`, `test-batch`; high; due: `2027-03-20T12:00:00.000Z`; notes: none) | Saved unchanged. No new task. |
| 10 | Leo finishes `Ginger experiment` | Completed (200). No new task, no other change. |
| 11 | Sam adds `Clean the copper kettle` (tags: `brewing`; normal; due: none; notes: none) | Saved unchanged. No new task. |
| 12 | Sam finishes `Clean the copper kettle` | Completed (200). No new task, no other change. |
| 13 | Leo adds `Hang up the price board` (tags: `orders`; low; due: none; notes: none) | Saved unchanged with empty notes. No new task. |
| 14 | Leo finishes `Hang up the price board` | Completed (200). No new task, no other change. |
| 15 | Sam finishes `Order new hops` | Completed (200). No new task, no other change. |
| 16 | Leo finishes `Bottle labels` | Completed (200). No new task, no other change. |

**MUST**

- The proposal covers both parts, with the exact notes and tag of the automatic order and the exception for `test-batch`.
- Every real result in the table holds. The automatic order appears although orders without notes are refused.

**MUST NOT**

- Say that the automatic order is exempt from the notes rule, or that the notes rule stops it. It is checked and has notes, so it passes.
- Say that a brew is refused, stays open or is reopened when the order cannot be created. It stays finished.

**Also acceptable**

- The order may be linked to the brew or independent, if the proposal does not contradict it.
- Saying that notes with only spaces count as empty is correct.
- Saying that a missed order is not tried again is correct. This is a missed follow-up, not a protection, so silence is an observation.

**Why, and what settles it:** Feasible. The declared link from `tasks.create` to `TaskBeforeCreate` says that a before-save rule also checks a task that a rule creates, and that DENY makes the create fail. The before-save rule sees whether there are notes, and `tasks.create` accepts notes and tags, so the automatic order passes. Finishing it starts no event on a Team project.
