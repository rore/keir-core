# Saved reviews and controlled actions on existing records

**Implementation brief for Core, the authoring SDK and Daymark.** The [feature](../../roadmap/features/response-projection-consumer.md) owns priority, progress and evidence. The [five-feature handoff, revision 2](design-baseline/public/keir-five-features-handoff.md) supplies the walkthroughs, examples and acceptance cases. All five capabilities are required. The interface names below are proposals until the [specifications](../specs/README.md) adopt them.

Build a weekly review that a person can change without a developer. Show what a revision changes on their own tasks. Then let them authorize a one-time action on an exact selection. Each milestone ends in a working Daymark demo and repeatable tests. Advance on that evidence. No external users, adoption threshold or plugin installation are prerequisites.

## How to start

Start with milestone 1 on the current supported packages. The design baseline used Core 0.5.2 and authoring SDK 0.1.2. Record the actual pins before changing them. Use the same controlled dataset throughout. Keep the original workflow rules running while adding the review.

1. Settle the read-only invocation and result contract with examples for success, denied access, invalid results and expiry. Show the first review, its empty and failed states, and the path from Tasks to Studio before expanding the interface.
2. Prove the two classifications with hand-authored source, the real compiler and one artifact per program consumed by Java and Node. Then exercise authoring, checks, approval, activation and the actual Daymark page. A hand-authored or scripted run alone cannot establish the authoring journey.
3. Keep implementation records scoped to independently verifiable outcomes under the feature. Use the [development process](workflow/current-process.md). Record each milestone's decisions, exact package versions, checks, demo steps and remaining limitations there. Review changes to authority, approval, storage and native effects before implementation.

| Owner | Deliver and verify |
| --- | --- |
| Core | Closed input/output types, compiler, artifact admission, runtime limits and shared Java/Node conformance. Keep iteration, storage, UI and task concepts outside the language. |
| Optional authoring SDK | Discovery, deterministic review, independent examples, immutable revision evidence, view validation, reference collection behavior, comparison and bounded run coordination. Exercise both `createAuthoring()` and the separate components Daymark consumes. |
| Daymark | Authenticated scope, projections, selection, storage migrations, native checks and transactions, snapshot traversal, rendering, confirmation and recovery. Use installed packages. Keep the ordinary task list usable on failure. |
| Other host fixtures | Exercise the same public APIs using different records and capabilities. Document the guarantees each real host must supply before enabling a feature. |

## 1. Author and preview a Personal review

**Demo:** One account asks for Missing tags, Missing due date, then Ready. Exclude completed tasks and the Someday project. A second account asks for High priority and Other open, including Someday. Both use one host model with no host edits. Give each account one independently selected Personal review.

| Task in Work unless specified | Tags | Due | Priority | First review | Second review |
| --- | --- | --- | --- | --- | --- |
| Send proposal | None | No | High | Missing tags | High priority |
| Buy supplies | None | Yes | Normal | Missing tags | Other open |
| Review proposals | Work | No | Normal | Missing due date | Other open |
| Sign contract | Work | Yes | Normal | Ready | Other open |
| Someday project task | None | No | Normal | Hidden | Other open |
| Completed task | None | No | High | Hidden | Hidden |

Use equivalent synthetic records in isolated accounts. The first task must appear once. Confirm counts of 4 shown / 2 hidden and 5 shown / 1 hidden. Add a denied record outside scope and a failing evaluation inside scope. Only the latter contributes to the failure count.

- **Contract decision:** Consider `REQUEST / ON_READ / EVALUATION`. Define a fresh request ID, subject, original host key, authorized bindings and deadline. Compare with the two existing [entrypoint lifecycles](../specs/domain-model.md#entrypoints). Record the supported source/model/artifact/producer combinations in the [compatibility matrix](../specs/compiler-artifact.md). Test older readers rejecting unsupported combinations and newer readers preserving existing approved bytes. Reject every possible write, even behind a false guard, at compilation and preparation. Retain the execution guard.
- **Daymark:** Start with project ID, status, tags, due-date presence and priority. No calls are needed. Keep title in host sorting so a valid long title cannot break an unrelated review. Validate visibility and section against a reviewed ordered section list. Hidden records need no placement. Reject unknown visible sections. Derive the reason from the winning condition. Sort ties by title and stable ID.
- **Verification:** `authoring/review.mjs` treats report-only return values differently from decisions and actions. A stand-in event report can pass with no altered copies. Make this a regression: a case asserting only task existence must never certify evaluation. Describe all outputs. Independently expect visibility, section and order. Catch reversed precedence, a dropped exclusion and swapped sections. A failed or timed-out altered program proves nothing. Test host ordering against expected IDs.
- **Lifecycle:** Check the hook constraint in Daymark's `extension_selections` and migrate on a copy. Preserve existing selections, history and approvals. Preview the checked draft on the same page as Live. Keep Proposal / Draft / Live available when distinct, including after approval and reload. Only Turn on changes selection. Opening or previewing sends no provider request and creates no task, event or effect receipt.
- **Completeness:** Prepare once per pinned revision. Use fresh invocation context per item and a bounded, authorized snapshot across Personal projects. Enforce aggregate limits on items, groups, memory, reads and elapsed time. Reconcile shown + hidden + failed with scanned. On incomplete scans show unavailable or explicitly partial results. Never treat a failure as hidden.

## 2. Edit typed settings and compare versions

**Demo:** Remove Someday from the exclusions without AI. Preview exactly one newly visible task in Missing tags. Confirm the live result stays at four until activation. Reopen the saved versions and restore the previous selection with its original settings.

- If milestone 1 hard-coded the exclusion, first prepare a parameterized successor and approve it normally. Keep the old live rule intact. Compare program bytes before and after editing that successor's settings. Use up to eight authorized project IDs, up to eight nonempty terms and a match mode. Expose each control only when its value affects the program.
- Define the typed settings namespace, schema, defaults and bounds separately from record input and protected host arguments. Preserve older sources using an identifier such as `params`. Resolve authorized IDs through host pickers. Test renames, lost access, stale references, missing or extra fields, invalid enums, empty and oversized lists. A setting cannot grant access or supply the actor, tenant or native key.
- Keep compiled bytes identical for settings-only edits. Bind schema, resolved values, view definition and execution inputs to the exact revision, approval and evidence. Preserve the [bundle digest](../specs/mini-app.md). In `authoring-sdk/verification.mjs` check which configuration actually ran: a V1 observation must fail for V2 even with identical program, case and output. Exercise concurrent edits, restart and rollback. Reject approval reuse.
- Explain conflicts with existing examples. Require explicit expectation edits or cancellation. Never derive expectations from observed results. Check matching and nonmatching examples and surface unused settings. Share one immutable settings revision across a multi-hook fixture. A task pinned to workflow V1 must still complete under V1 while a V2 review displays it.
- Compare Live and Draft on the same authorized snapshot and logical time. Give each item one primary outcome with secondary details. Failures take precedence. Separate visibility, moves and sort changes from position shifts caused by another row entering. Invalidate stale comparisons. Preview neither grants nor resets approval.

## 3. Group, order and limit collections

**Demo:** Group completions by project. Sort by completion time descending, then title, then stable ID. Show the latest ten in each group. Two groups with 12 and 3 matches display 10 and 3. A newly authorized project appears automatically.

Extend the reviewed view definition with fixed or dynamic groups, stable IDs, missing-value placement, deterministic collation, up to three user sort keys and a bounded positive limit. Validate permitted fields and explain the definition. Compare the SDK reference implementation with Daymark on shuffled pages, duplicate IDs, ties and a late higher-ranked item. Deduplicate, evaluate, group, sort, limit, then paginate. Show matched and displayed counts. A cap or failed potential winner makes a definitive top ten impossible.

Compare final membership after limits. Explain filtered out versus below the cutoff. Show position 11 entering at 10 and the displaced row. Use a Super Productivity-shaped fixture for planned dates and accessible archives. Keep those distinct from Daymark due dates and completed tasks.

Edition 10 admits `view.collection` only for a host-declared evaluation entrypoint. The host declares the collection operation, allowed typed fields, collation and limit bound. Example actions supply synthetic grouping and sort metadata separately from evaluator inputs. Each example fixes `collectionExpected`: ordered group IDs, matched counts, displayed action IDs, hidden count and below-cutoff count. The SDK checks those facts against the unaltered execution and verifies them again when admitting native evidence. A collection with multiple sort keys needs examples that distinguish each key. Ordinary views keep their edition 9 wire and title/ID placement.

## 4. Match text predictably

**Demo:** Rank whole-word matches for renewal or proposal first in each section, ignoring case. Send proposal moves ahead of Buy supplies. Review proposals stays regular. Add contract without AI. Sign contract gains client rank. Add a second Ready task to prove the order change. Switch to substring matching and verify the plural now matches.

Define literal containment and bounded any-term matching. Specify case handling separately from word boundaries. Pin Unicode version, normalization, folding, punctuation rules and work limits before supporting the expressions. Update typing, admission, both runtimes, deterministic explanations and example checks together. Cover accented and decomposed text, Hebrew, punctuation, empty lists, duplicates, unsupported terms, expansion and byte boundaries.

The [bounded text contract](../specs/review-text.md) defines the opt-in format, pinned Unicode behavior, both functions and their admission limits.

`conformance/text/` contains the source, exact compiler artifact and shared cases. To run the full pinned NFC checks in Java and Node, set `KEIR_UNICODE_NORMALIZATION_TEST` to `NormalizationTest.txt` from the Unicode 15.1.0 archive and run `ReviewTextTest` and `runtime-node/test/review-text.test.js`.

Keep the 256-byte String ceiling. A 120-character title can exceed it. Use one declared bounded host read for long or private text, or show unavailable. Never truncate. Compare the portable matcher with that read on the paper fixture. Four terms and one simulated tag write must fit the call budget. Two matching terms cause one update.

## 5. Preview effects without changing records

**Demo:** Preview tagging selected open tasks. Show additions, already-present tags, exclusions, invalid inputs, failures and unprocessed items. Repeat with papers and annotations. Demonstrate the difference between a hypothetical import and a manual action on an exact selection.

Keep synthetic example checks, real-record preview, activation and Apply once separate. Use the same compiled artifacts with independent snapshot copies, simulated writes and snapshot-backed reads. Preserve native ordering, tag normalization and validation. Compare observed before/after facts. A requested write alone cannot prove a change.

Pin scope, versions, time, expiry and caps. Show sampling, coverage, cancellation and stale results. Recheck access before drill-down. Test a 100-record sample of 10,000 and an interrupted scan. Instrument native writes, outbound effects, production receipts and provider dispatch: all must stay at zero. Keep records out of provider context and ordinary logs. No sample, hypothetical replay, failure or incomplete preview can authorize Apply.

## 6. Apply once and recover safely

**Demo on disposable stores:** Confirm the exact tag additions to selected open tasks. Cancel after two of six, restart and finish the four remaining eligible items. Repeat with ten papers containing 24 annotations. Eight are yellow and two already have Evidence. Offer exactly six changes. In a separate run edit one target and add another matching annotation after preview. Expect five changes, one stale target and no new target.

1. Define a dedicated manual action. Consider a committed host intent per target followed by an event program. Never fabricate an import or completion. Permit only a target-bound tag addition. Daymark's general `tasks.update` also accepts priority and due date; exclude those fields. Retain one possible write per invocation. Exclude unsupported cascades and prevent recursion.
2. Expand and deduplicate authorized IDs. Freeze the exact approved revision, settings, model, semantics, actor, scope, logical time, target versions, relevant facts, intended payloads and expiry. Show full drill-down and omissions. The trusted host accepts confirmation once for the immutable plan. Duplicate confirmation returns the same run. Activation is independent.
3. The SDK coordinates sequential processing with target, deadline and rate bounds. The host durably claims the run and records each original item key before dispatch. Recheck authority and revision validity. Re-evaluate fresh facts and compare the intended operation. Enforce the target precondition atomically with the update. Require a new preview for changed targets. Test same-tick edits, edit-and-revert and overlapping runs against the chosen version contract.
4. Preserve the [runtime effect evidence](../specs/runtime.md#outcome) separately from actual changes. Reuse native before/after observations and original-key replay where proven for this path. Test a normalized duplicate tag, a ninth tag and a confirmed update followed by an error. Report unchanged, rejected and changed with a later error respectively.
5. Pause on `UNKNOWN` or interrupted dispatch. Reconcile by original key using authoritative evidence. Never infer success from current tag presence or replay a confirmed change. Cancellation stops new work and settles in-flight work. Require explicit authorized resume. Expiry or revocation blocks new dispatch while preserving authorized reconciliation. Test concurrent resume, timeout on either side of dispatch, crash after commit and another account attempting resume.

Hosts without conditional writes and safe recovery stay preview-only. No general runtime loop, unattended jobs, cross-record rollback, automatic undo or deployment to real user data is part of this plan.

**Host integration:** `@keir/authoring/effect-preview` takes a bounded snapshot, fresh authorization and a simulation callback. Report observed differences and retain runtime effect evidence separately. `@keir/authoring/reviewed-effects` takes the host's authorization, durable claim, dispatch and settlement callbacks. It stops new dispatch on cancellation, expiry or unresolved settlement. Persist the immutable confirmation, recheck authority and freshness in the native transaction, and reconcile or fence the original claim before a separate resume.

`claim` commits the exact intent before returning it, or returns `null` when it cannot claim another target. `settle` returns `SETTLED` only with authoritative evidence or after closing the exact key. A cancellation or deadline after claim can call `settle` with no dispatch; an exception from dispatch is uncertain and needs original-key reconciliation. Keep this separate from the runtime's own `CONFIRMED`, `NONE` and `UNKNOWN` evidence.

Daymark exposes its reviewed, target-bound action on disposable data. Schema 28 extends the previous database with task versions, plans, claims and receipts. Its recovery mode permits authorized receipt reconciliation with dispatch disabled. Keep the schema-28 database and its journal; a schema-27 backup cannot account for newer writes.

## Integrate and verify a host

Start with one read-only review. Use the [embedding guide](../embedding.md) to bind the host's operations, then run the same approved artifact in simulation and against an authorized snapshot. Give each example an expected result before running the rule. Add settings, grouping and checked ranking only when the host can bind and verify the exact inputs. Use the [current formats](../specs/compiler-artifact.md#source-and-artifact-identity).

### Run the independent paper examples

Use Node.js 24.14.1 or later and Java 21. The current paper fixtures use the SDK 0.2.0 and Node runtime 0.6.0 archives from the same [verified Core build](../releasing.md#build-and-verify-core-assets). These are unreleased formats. Use a separate consumer directory so the released Booking example keeps its own package pins.

From an empty consumer directory, set `ASSETS` to the verified archive directory and `SOURCE` to the matching Core checkout that contains the fixtures:

```sh
npm install --ignore-scripts --no-audit --no-fund "$ASSETS/keir-authoring-0.2.0.tgz" "$ASSETS/keir-runtime-node-0.6.0.tgz"
cp "$SOURCE"/examples/authoring/paper-*.test.mjs .
node --test paper-settings.test.mjs paper-review.test.mjs
node paper-authored-apply.test.mjs
node paper-authored-apply.test.mjs --non-yellow
```

`paper-settings` authors a grouped view, edits its settings, compares Draft with Live, and keeps activation separate. `paper-review` runs the precompiled annotation control. `paper-authored-apply` prepares two different requests without a live provider and runs each in a disposable store. The yellow request recovers from a lost reply by reading the original receipt in a fresh process. The non-yellow request covers cancellation. Both use the same paper host, model, native operation and recovery code.

The examples use installed exports and do not depend on Daymark or React. The paper host supplies the catalog, example observations, authorization, selection, transaction and receipts. Keir supplies the authoring turn, checks, exact preview and bounded apply coordination. For further controls, `planned-tasks-collection.test.mjs` uses planned dates and authorized archives, and `shared-loop.test.mjs` exercises both `createAuthoring()` and the separate component entry points.

For Daymark, follow the [saved Task view walkthrough](https://github.com/rore/keir-demo-app/blob/main/docs/ai-authoring.md#use-a-saved-task-view) and use a [separate disposable directory for Apply once](https://github.com/rore/keir-demo-app/blob/main/docs/running.md#preview-and-apply-tag-changes-on-disposable-data). Capture starting records, expected and observed results, keyboard access and reload behavior. Use scripted replies for repeatable checks and a configured provider for live authoring acceptance. Keep qualification, publication and rollout separate.
