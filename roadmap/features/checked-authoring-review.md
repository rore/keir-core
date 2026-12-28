---
id: "checked-authoring-review"
title: "Show people what a customization really does"
status: "in-progress"
priority: "high"
commitment: "committed"
milestone: "Author and activate customizations through AI"
repo: "keir-core"
---

## Summary

A person approves a customization by reading its description. This work replaces the unchecked AI description with a review derived from the compiled program and the host's declarations, as specified in the [approved design](../../docs/internal/keir-authoring-design.md#7-proof-and-studio). The corrected candidate is in offline review. Live acceptance and delivery remain open.

Three reviews on 2026-12-23 reached the same conclusion. Two of them were independent.

**Evidence from live sets 2 to 5:**

- No activated program gave a wrong real result. All six failed cases were wrong or unsupported statements. Four were saved in the proposal.
- The AI also writes the examples. In 2 of 6 proposals that can refuse a new task, the refusal could be removed and every example still passed.
- At 34 of 40 cases passed, a set of ten passes about one time in five. More sets of ten cannot show whether a change helped.

## Decisions

1. **Code describes the program.** Core turns each program and the host's declarations into a structured review: when it runs, its conditions, its action or refusal, and what follows if a step fails. The AI's text stays as a summary, marked as such. A program that cannot be fully described cannot be confirmed.
2. **The host supplies the words.** Its semantics document gains a label and meaning for each field, what a failed program leaves behind, and what the other side sees when a link does not hold. No renderer knows a host.
3. **Examples must show the rule working.** Before the proposal is shown, the host runs the examples in isolation. It then runs them against altered copies of the programs: a refusal that never happens, an action that never or always happens, a condition left out, a value left out. An example must notice each one.
4. **A missing refusal or action blocks the proposal.** Each Send allows at most two provider requests, including at most one correction shared across program and example fixes. Other gaps are shown to the person as not verified.
5. **Expected results are fixed before anything runs.** A correction may add examples or fix a diagnosed program error. It cannot drop an offered case or change its expected result. A saved example is the one exception: when only unchanged examples of the saved version fail, the AI may replace those at their original IDs and positions. The person sees every saved example that a new revision changes or drops.
6. **The decisions stay with the person.** Confirm and check, Approve and Turn on do not change. The early run saves nothing.

## Steps

| Step | Work | Done when |
| --- | --- | --- |
| 1. Prototype | Describe the saved proposals of sets 4 and 5 and find the gaps in their examples. No AI calls. | Every program is described or refused. The two unproved refusals are found. A deliberately altered rule reads differently from the original. |
| 2. Declarations | Add the new facts to the semantics format, Daymark and the inventory host. Leave out relationships that name a hidden operation. Say what counts as having notes. | A test against the real host backs each new fact. |
| 3. Product | Show the derived review in Studio. Run the example check before the proposal. Show created-task details in Personal examples. Freeze expected results during a repair. | Unit, native and browser checks pass, on both hosts. |
| 4. Skill | Remove what code now does, and the instruction that a failed write always removes the protection. Keep "I cannot tell" apart from "the application cannot". | The skill is shorter and names no host. |
| 5. Measurement | Keep a fixed set of retired cases and run each several times. Score behavior, statements in the review, statements in chat and example gaps separately. | A before and after comparison on the same cases. |
| 6. Acceptance | One fresh set from an independent writer. | See below. |

**Release rule:** no wrong behavior, no unsafe promise and no unproved refusal or action, in any run. Other wrong statements are counted and reported as a rate. The target rate is set from step 5, before step 6 starts.

## Not covered

- Statements in chat can still be wrong. Step 5 measures how often. A second AI pass is considered only then.
- A program and its examples can share one misunderstanding of the request. Only the person can catch that, which is why the description must be exact.
- A Team project holds one customization and its events cannot change later. That limit needs its own decision.
- A later edit can change whether a rule applies. For example, raising a task's priority can make a rule wait for a follow-up that was never created. The review states when each condition is read.

## Progress

- 2026-12-23, step 1 done: all 18 saved proposals of sets 2 to 5 can be described. On the 15 Daymark proposals of sets 4 and 5, 151 altered copies ran without an error. They found both unproved refusals (set 4 case 1, set 5 case 8) and untested conditions or values in seven other proposals.
- 2026-12-23, steps 2 to 4 implemented: Core describes programs and makes the altered copies, and both hosts declare the words. Studio shows the derived review and checks examples before showing a proposal. The final review of those checks is still open.
- 2026-12-23, step 5 started: one pass over the 20 retired cases of sets 4 and 5. The provider project reached its spending limit, so 15 cases ran to the end.
  - 14 proposals were made. None was blocked, 13 had no gap in their examples, and one showed an untested condition to the person.
  - 14 of the 15 cases had the right real results. In set 5 case 2 the assistant wrongly said that a check was impossible, and prepared less than was asked.
  - On the inventory host without a declared link, set 4 case 6 asked about the spelling of a label and said it could set the rule up. It should have said that it cannot promise the behavior. No proposal was made.
  - Two corrections followed. One Daymark limit now says what a check before saving can still look up. The skill now checks whether a behavior can be promised before it asks about details. Neither has been tried live.
- 2026-12-23, step 5 done with 31 runs of the retired cases on the corrected packet: all 20 once and 11 twice. The rest was cancelled to save cost.
  - All 31 runs had the right real results. The impossible-check mistake did not return.
  - On the inventory host without a declared link, the assistant proposed the protection. A field description added in step 2 stated that link, so the assistant was right to use it. The sentence is removed, and the specification now says that such facts belong in `relationships`. Not tried live since.
  - One message out of 50 ended without a proposal although one was due. An example used an action that starts none of the proposed programs, Daymark named the wrong reason, and then refused to let the example go. Both are corrected and tested offline.
- **Target for step 6:** the release rule holds in all ten cases, with at most two other wrong statements in the whole set.
- **Spending rule from here:** offline checks first, and no live run without the user's agreement. Step 6 runs each case once, about $0.11 a case. It starts with the riskiest case and stops at the first break of the release rule, so that unseen cases stay usable.
- 2026-12-23, earlier step 6 run: ten fresh cases from an independent writer, committed before the run and each run once. [Cases](../../docs/internal/authoring-live-acceptance-cases-6.md), [transcript](../../docs/internal/authoring-live-acceptance-transcript-6.json). 18 provider calls, about $1.28.
  - **The earlier build met the recorded target.** The author of the skill found no break of the release rule or other wrong statement. The grading was not independent. The result applies to the tested build and does not accept the corrected candidate.
  - All eight cases that turn something on had every expected real result. The two cases without a proposal were answered correctly. This includes the inventory host without a declared link, where the assistant refused and named the missing link.
  - One message ended without a proposal although one was due (case 5). The customer changed a saved customization. The assistant's programs were right, but it kept a saved example that contradicts the change. Expected results are fixed, so Daymark refused the proposal. The customer's next message got a correct one.
  - The derived review can be right but hard to read. In case 2 it repeats a condition inside its own opposite.
- 2026-12-23, after step 6: the user agreed to the exception in decision 5, and it is built and tested without AI calls.
  - The recorded replies of case 5 ran again in Studio, with one reply edited to follow the new instruction. The first message then got a proposal, and every real task result was right. The original reply, which rewrote several examples, is still refused.
  - The replay also showed that a new message could already change a saved example without telling the person. The proposal now lists such changes.
  - One [live run of case 5](../../docs/internal/authoring-live-acceptance-transcript-6-case-5-after.json) on the then-current packet, 3 provider calls, about $0.27: the change got a proposal on the first message, and every real task result was right. The assistant updated the saved example itself, and the proposal listed it. The replacement of a failing saved example was not needed, so only the replay covers it. The assistant first asked one question it did not need to ask.
  - The derived review no longer repeats a condition inside its own opposite. A test compares 3,000 generated conditions with their source for every combination of labels. The saved proposals of set 6 read the same as before, except case 2, which is now short.
  - Daymark shows examples with readable names instead of field names.
- 2026-12-23, offline correction: the candidate restores the two-request cap and prevents dropping a case during correction. See the [Work Record](../../.agent-workflow/tasks/keir-authoring-rewrite.md#post-cutover-corrections) for the evidence and review. Final combined verification, live acceptance and delivery remain open.
- 2026-12-24, local technical GO: Daymark compiles the altered copies in one JVM and uses Core's reusable example verifier. All 19 scripted messages across Personal, Team and JVM inventory matched the baseline after the final corrections. Before those corrections, median verification time fell 39–49% across three measured workflows, excluding provider time. A failed or incomplete batch is discarded without retry; an untested refusal or action still blocks the proposal. See the [mutation verification Work Record](../../.agent-workflow/tasks/mutation-verification.md#result-review) for the reviewed trees and evidence. Integration authorized on 2026-12-25. The broader feature remains open.

## Follow-up

- **Ground the first response in the request and the authorized host facts.** The assistant should prepare supported requests, ask only about an unresolved choice that changes the outcome, and distinguish a known limit from a missing guarantee. A weaker proposal requires the person's agreement. Distinguish an assistant's interpretation from what the program does and what the examples showed. The [work record](../../.agent-workflow/tasks/authoring-intent.md) owns the shared correction and independent checks across hosts.

- **Live / Draft comparison stays available after confirmation.** Daymark `0705877` opens the checked draft while keeping the verified live version available in Personal and Team Studio. Independent review, both screen widths, hosted CI and the backed rollout passed. See the [delivery record](../../.agent-workflow/tasks/daymark-saved-version-switch.md#delivery).

- **Proposal / Live switch delivered.** On `b18d826`, a text acknowledgment could obscure an unsaved rename and leave a misleading save claim in the conversation. The switch retains valid pending proposals after text replies, gives a newer saved draft its own view, and keeps historical proposals readable without a confirm action. The backed rollout to `1b2144f` preserved the active rule, saved work and settings. See the [delivery record](../../.agent-workflow/tasks/daymark-proposal-switch.md).

- **Historical Personal tag-count evidence corrected.** Older scenarios could count multiple spellings of the same tag separately and record a pass for a result Daymark would not produce when saving a task. As of `1b2144f`, new checks reject noncanonical tag input. Both affected reports were verified as historical and cannot authorize a new choice. Original reports and existing native selections are preserved. See the [verification record](../../.agent-workflow/tasks/daymark-historical-tag-evidence.md).
