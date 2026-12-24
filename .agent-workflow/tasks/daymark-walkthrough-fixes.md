# Daymark walkthrough fixes

<!-- agent-workflow:start -->
**Outcome:** Business users can start, understand, use, stop and restart rules in Personal and Team work without technical assistance.

**Target:** Daymark `0933729` with Core `ed391ca`.

**Scope:** Address the five functional findings, ten usability findings and first-use findings in the walkthrough below.

**Constraints:** Preserve permissions, checked revisions, stale-action protection, receipts, lifetime pins, historical readers and the two-call limit. Keep authoring host-independent.

**Completion criteria:** Demonstrate the corrected lifecycle in both scopes, truthful and concise review, task feedback and first-use journeys on desktop and phone. Review the tested changes independently.

**Requirement baseline:** {"source":"work-record-initial","outcome":"Business users can start, understand, use, stop and restart rules in Personal and Team work without technical assistance.","scope":"Address the five functional findings, ten usability findings and first-use findings in the walkthrough below.","constraints":"Preserve permissions, checked revisions, stale-action protection, receipts, lifetime pins, historical readers and the two-call limit. Keep authoring host-independent.","completion_criteria":"Demonstrate the corrected lifecycle in both scopes, truthful and concise review, task feedback and first-use journeys on desktop and phone. Review the tested changes independently."}

**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:daymark-composed-business-capabilities"}],"pull_requests":[]}

**Risk:** High

**Complexity:** Large

**Reason:** Restarting a rule changes an activation restriction. An obsolete approval must never silently replace a newer selection.

**Discovery:** The [Studio journey](../../docs/internal/daymark-studio-journey-and-verification.md) passed the original and revised Personal and Team cases in the isolated live walkthrough. An unrelated request failed after Team Turn off and worked in a fresh project. The precise rejection cause is unknown. `shared-completion-authoring.mjs`, `team-capability.mjs` and `extension-lifecycle.mjs` compare selections to a saved base. `SharedCompletionStudio.tsx`, `Customizations.tsx`, `TeamCapability.tsx`, `Studio.tsx` and `main.tsx` expose the results.

**Material assumptions:** Existing receipts can prove the latest explicit stop of the same approved revision. If they cannot, recheck that exact saved source without a provider call and require fresh approval. Never infer permission from an empty selection. Stop and review any proposed migration, loss of compatibility or change to a public contract.

**Plan:** Reproduce the lifecycle failures first. Trace saved context in `team-authoring-turns.mjs` separately from the draft and selection guards. Correct the UI and server together. Reuse verified review data, current authority checks and existing components. Consolidate duplicate messages, simplify the task and Studio views, and update affected Demo guides and regressions. Use the checklist below.

**Verification plan:** Lifecycle → exercise fresh versus resumed work, unchanged restart without an AI request and rejection after conflicts, loss of access or revocation.
Review → compare all entry points against saved conditions, examples, failures and changes, including OR and AND.
Tasks → verify actual results, no change, unknown effects, permissions, parent identity, old and new tasks and notification clearing.
First use → check both scopes at 390 and 1440 pixels through Confirm, Approve, Turn on, Stop and reopen, including keyboard focus and interrupted replies.
Compatibility → build, focused native and browser regressions with the pinned packet, saved-work checks and independent result review.

**Plan review:** Agent technical review: [restart and fresh context](#plan-review). Independent review of Demo `0933729` and Core `ed391ca` requested stronger transaction, task identity and fresh-discussion tests. GO on the amended plan.

**Approvals:** Approved by user 2026-12-23: implement the walkthrough corrections and review them independently. Approved by user 2026-12-24: integrate the completed changes on `main` following the result summary.

**State:** Ready for review
<!-- agent-workflow:end -->

## Walkthrough checklist

- F1. A fresh Team discussion after Turn off starts without an inactive rule as current context. Preserve deliberate editing and history. Retain a safe rejection reason and offer a useful next action.
- F2. Allow explicit restart of the unchanged, checked, approved rule after its own stop, without another AI request. Require fresh selection details and valid authority, compatibility, evidence and exact revision at execution. Reject intervening selections, stale tokens, partial overlaps and revoked work. Respect each Personal hook and the Team project. Distinguish turned off from never activated.
- F3. Explain before Team Turn off that existing tasks keep their original rule and new tasks do not use it. Keep emergency revocation distinct.
- F4–F5. Clear stale Personal notices on the next action. Show the complete either-tag and both-tag conditions consistently in lists and Studio.
- U1–U2. Name Personal work, distinguish waiting proposals, and avoid empty list entries from opening Studio. Lead with short readable example outcomes and changes. Keep exact before/after details, failures and gaps accessible.
- U3–U6. Remove redundant no-change boxes. Show verified Team effects, distinguish linked tasks by parent, explain disabled actions and tell members which rules affect their work without exposing restricted data.
- U7–U10. Lead with one clear review, fold repetition, remove jargon and misleading states, clarify progress and Stop without guessing unknown outcomes, and distinguish viewing history from resuming.
- First use. Explain customizations with examples from available facts. Protect unsent text on identity changes without leaking across people. Simplify provider setup and cost display without hiding small charges or holds. Put errors beside fields. Remove dead actions, explain empty history, show tags and exact filtering, clarify all-project Personal scope, and align Studio controls.

## Plan review

- F1: Keep fresh intent separate from the saved draft's model set through clarification, follow-up, preparation and Confirm. Keep the actual draft and selection concurrency checks. Test a different set of hooks after stopping, a concurrent change before Confirm, deliberate resume with the original context and a safe diagnostic with a next action. Do not infer the original compiler failure.
- F2: In `team-capability.mjs` and `extension-lifecycle.mjs`, revalidate in the write transaction. Only allow direct restart if the last explicit stop of the same revision and approval accounts for the current project generation or every affected Personal hook. Primary-hook history alone cannot prove this for multiple hooks. Without full proof use a fresh check of the exact saved source and fresh approval without AI. Reject pre-stop tokens, intervening activation and stop, partial overlap, changed proof or compatibility, lost permission and revocation without writes.
- Require a new Team activation receipt. Exercise a task created before stop retaining the original activation and its own linked gate, one created while off remaining unbound, and a new one bound to the restart receipt. Revoked Personal admissions stay revoked after restart.

## Implementation

The planned paths received a GRAY Redline verdict. Activation risk raises the classification to High. Use isolated synthetic data and scripted provider replies for regression tests.

The Demo implementer accepted the checklist. The first lifecycle changes cover the Studio routes in `app.mjs`, proposal diagnostics in `mini-app-authoring.mjs`, the four services above and `tests/studio-restart.test.mjs` with its host fixture. The service checks the Team stop receipt or the generations of all affected Personal events. When direct restart is unsafe, it can check the saved source again for a new approval.

Interim review on `0933729` plus local edits: all six lifecycle tests passed. A separate test with the pinned edition 3 packet and scripted replies activated a Team follow-up, stopped and restarted it without AI, stopped it again, then confirmed a different rule after a follow-up question. Tasks rejected missing notes and accepted supplied notes.

Two additional checks failed on the first implementation (`shared-completion-authoring.mjs` blob `fa7d270`, `team-authoring-turns.mjs` blob `0967804`). With version 1 on and version 2 checked, stopping version 1 still left a new discussion constrained by version 2. An interrupted Team evidence save during recheck advanced the draft but left no way to recheck or approve it. Both cases were returned for correction and regression tests. Review remains open for those fixes, the UI, task feedback, documentation and combined verification.

## Result review

Agent technical review: Independent Daymark correction review and [reviewer replay](#evidence).
Reviewed revision: b63f4590f3477c0388373fd92ca2bf9c799f4ad7
Verification adequacy: Sufficient for F1–F5, U1–U10 and first use.

**Integrated on Demo `main`** in [7d00a2a](https://github.com/rore/keir-demo-app/commit/7d00a2a6473338b29c63f86d704d40ef8debfd21). Its tree matches the independent technical review above. The user approved integration after the result summary. No change to the Core packet, database schema or authority model. The High classification remains appropriate for activation. [Hosted verification](https://github.com/rore/keir-demo-app/actions/runs/51549920069) passed in 14 minutes 33 seconds, within the 35-minute limit. Preview verification remains open. The [settings and documentation follow-up](daymark-settings-docs.md) covers the walkthrough images.

The independent reviewer accepted the generated-task fix in `dc67c9b3bc6cd160117f063516ed99169c8120bb` subject to passing browser checks and removing a provisional error handler. Both conditions were met. The final diff from that tree only removes the handler, simplifies the Team error message and adjusts its assertion. The implementer reported a passing type check, build, 60 browser tests including both JVM cases and 194 Team tests on `dc67c9b3`. The reviewer separately ran both dotted-reference browser tests and replayed the print order at both widths. The checked example correctly named the observed proof or referred to the original step when the title was unknown. The final phone check confirmed that revocation blocked the earlier task, suggested contacting an admin and allowed new work. A remaining usability issue is that the earlier Team error can stay above the list after adding an unrelated task.

The implementer reran the Team lifecycle browser and Team unit suites successfully after the message change. The manager reconciled the owning roadmap with the final tree, review outcome, remaining usability issues and delivery gates.

### Earlier findings and corrections

Agent technical review: independent Daymark result review. Reviewed revision: Demo tree `fe774fee78c35814fe51cf8a7d6f26d9d9221f4e` on `0933729`. Verification adequacy: insufficient for recovery and accurate examples. The implementer reported a passing build, 890 unit passes with 14 skipped, 360 browser passes with two skipped and 32 saved databases checked. The mobile display test passed alone after timing out under parallel load. No live provider calls or preview update.

The reviewer reproduced the tree, checked all 33 changed paths and reran four service checks and six Chromium journeys at 390 and 1440 pixels. Both interim failures are corrected. The previously skipped JVM service and catalog checks passed. The JVM inventory browser journey failed at `shared-completion-studio.spec.mjs:854`: the rule trigger was hidden. Its short examples described both denied and allowed releases as doing nothing. The phone proposal heading also contradicted its verified tag conditions.

Independent review also found that an interrupted Team revision offered no recovery while its predecessor was still on. A separate interrupted evidence write reproduced this. The lead examples could present expectations as results after failure or uncertainty. The Team guide overstated which draft a resumed discussion edits. These findings were returned together for correction. Recheck the affected behavior and review the resulting diff before acceptance.

Agent technical review: independent correction review. Reviewed revision: Demo tree `16dffdce5a505e47a1b9bbe3b6e5a429707e7e3f`. Verification adequacy: sufficient for lifecycle recovery, stale actions and other hosts. Two example issues block acceptance. A completion could name an expected child after the earlier step observed another title or could not verify it. Inserting a step in the middle could be described as adding the last step. The reviewer confirmed the first issue with the saved print example and simulated mismatched and unknown observations in Chromium. The second follows from the packet comparing steps by position. The implementer was asked to correct both and add regression checks. Recheck the changed examples and wording on the final snapshot.

On `6a824444a578b000c44d401bee033084be52bba8`, the reviewer verified that the details compare positions, normal priority is visible, and the print example uses the observed title or refers to step 1 if unknown. The new Resume notice and the deletion and revocation messages passed the phone checks. The implementer reported a successful build, type check, 68 affected browser tests including both JVM cases, and 194 Team service tests before the final UI edits. Independent review identified a missed case: a valid dotted action name such as `Save.Intake` broke the link to its generated task. Replaying the same example with that name showed “from step 0”. The implementer was asked to use the complete reference and distinguish tasks created on save from follow-ups created on completion.

## Independent live check: predictions

Use an isolated build, synthetic tasks and the normal UI at 1440 and 390 pixels. Review each proposal before confirming. Reuse the same rules at both widths.

- Personal event planning: completing a task with either `venue` or `catering` creates one “File supplier invoice” in its project. Neither tag creates nothing. Both create one. After changing to both tags required, each single tag stops creating the follow-up. Turning off stops it and restarting restores it.
- Team print orders: a high-priority order creates one linked “Check proof” for Leo. The original must wait for its own proof. A normal order has no review. Change this to cover normal orders too, leaving low priority alone. Previously admitted orders keep their original behavior. A stopped rule must leave new work alone. Restart it, then stop it again and start a different discussion in the same project.
- Fresh Team request: require notes on tasks tagged `refund`. A blank refund is refused. A documented refund and an unrelated task are accepted without creating proofs.

The manager updated the [owning feature](../../roadmap/features/daymark-composed-business-capabilities.md) in this checkout. It distinguishes the original implementer walkthrough from the independent retest.

## Evidence

Demo tree `9618879b71e0ad3a367924f640920490367a5334` corrects the five issues from the first review. The implementer reported successful type checking and build, 895 unit tests passing with 13 skipped, 363 browser tests passing and all 32 saved databases passing. The reviewer confirmed the live source matches this tree and reran both JVM browser journeys successfully. The separate native process run covered 12 of the skips. The remaining POSIX file mode check does not apply on Windows.

Independent live walkthrough, 2026-12-23. Frozen Demo `src` tree `c89ba342c11aff1e87d83685d6ac63cc8f8110a4` on `0933729`, Core `ed391ca`, edition 3. The reviewer drove Chromium through the normal UI with OpenAI `gpt-5.6-terra`. No prebuilt offers, direct writes or changes to the host or prompt between the accepted requests. At both widths, the same saved version, state and next action stayed visible and reachable with full examples open for all five versions.

| Journey | Observed in Tasks |
| --- | --- |
| Personal versions 1 and 2 | The four tag combinations gave 0, 1, 1, 1 invoice tasks, then 0, 0, 0, 1. Both tags gave 0 while off and 1 after restart. |
| Team version 1 | Two high orders each got a separate linked proof assigned to Leo. Finishing the other proof left the first order blocked. The correct proof allowed the owner to finish the order separately. Work from before activation was unaffected. |
| Team version 2 | The earlier normal order stayed free. New normal and high orders got proofs. Low did not. Old orders from both versions stayed blocked after Turn off until Leo completed their proofs. A new high order while off had no proof and remained free after restart. A new normal order after restart got a proof. |
| Team version 3 | After another stop, a new discussion in the same project prepared the unrelated refund rule. Missing notes blocked save and kept the form. Adding notes worked. An ordinary task saved. Neither created a proof. An earlier order still required its proof. |

Separate checks passed for both lost first checks with a predecessor still on, both fresh Team discussion cases and 12 native process and abrupt termination tests. The browser driver interrupted one request, leaving a spending hold. Six responses succeeded, including one refreshed proposal after a session change. No task, check, approval or restart used AI.

The live walkthrough found an expired Personal proposal still advertised as ready. A Team example said normal orders were unaffected after they started requiring proof. The first view exposed internal step names and 26 lines of changes. On a phone the explanation of Resume was above the visible history, and Notes still said optional beside the refusal requiring it.

The reviewer replayed the saved offers offline on Demo tree `16dffdce5a505e47a1b9bbe3b6e5a429707e7e3f`. Switching users removed the offer to confirm. Reusing the request filled and focused the editor. Only Send made another request to the scripted provider. Checking the revised print rule showed numbered examples, Leo, the linked proof and the blocked order. Exact differences were available on demand. Approval stayed in view at both widths. The example for the newly affected normal order still omitted its priority. The reviewer asked for that input and clearer wording on Resume.

On a copy of the live database, History showed the warning next to Resume on entry. Resume opened the latest refund rule. The refusal retained the form without calling Notes optional. Three completed Personal tasks each opened a distinct invoice through the saved result. Identically titled Personal follow-ups still look alike in the list. Personal follow-ups have no Team parent relationship. A separate service check changed the selected Team revision while holding its generation constant: the old recheck returned 409 and made no writes.

These checks use isolated local builds. The intended next deployment is the existing Daymark preview after integration and release checks. It has not been changed.

On `16dffdce`, the implementer reported a passing build and type check, 895 unit passes with 13 skips, 364 browser passes without skips, and all 32 historical databases passing. The reviewer also ran both JVM browser cases and the single-step mismatch and uncertainty case successfully. On a disposable copy at 390 px, cancelling then confirming Personal deletion kept the tasks. Emergency revocation of the refund version removed restart and prevented completion of a task admitted under it. Two messages still used “selection” and “pinned” and were returned for simpler wording. The service and browser suites cover lost replies, spending limits and loss of membership separately from the live walkthrough.

The browser job now receives the same staged Core packet and verified digest as the service checks. The [published base job](https://github.com/rore/keir-demo-app/actions/runs/51347448762) took 13 minutes 2 seconds, including 6 minutes 2 seconds for browser tests, against a 35-minute ceiling. The two JVM browser checks still require separately supplied fixtures.
