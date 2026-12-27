# Keir | Five features for user-defined workflows

**Architecture and implementation handoff · Revision 2 · 27 December 2026**

**Status** Proposed scope for Keir Core, the authoring SDK and Daymark. Names and examples below illustrate contracts. They are not released syntax or APIs.

## Decision summary

This revision supersedes the four-feature handoff. **Start with a saved Daymark review.** Let users group records by a host field, sort by more than one key and limit each group. Then prove that the same review and approval machinery can support a separately confirmed change to existing records.

| Feature | What the user gets | Main engineering responsibility |
| --- | --- | --- |
| [1. Evaluation and collection views](#1-read-only-evaluation-and-collection-views) | A personal view with selection, grouping, ordering and limits | Core evaluates one item. SDK validates the view definition. Host supplies data and renders. |
| [2. Parameters](#2-typed-customization-parameters) | Editable settings without another AI call | Core types values. SDK binds them to reviewed revisions. Host resolves authorized choices. |
| [3. Text expressions](#3-bounded-text-expressions) | Predictable keyword matching | Core defines portable semantics. Host handles long or private text. |
| [4. Impact preview](#4-collection-impact-preview) | An explanation of what would change on existing records | SDK compares outcomes. Host provides authorized snapshots and isolated services. |
| [5. Controlled bulk execution](#5-controlled-bulk-execution) | A one-time, recoverable action on a reviewed selection | SDK coordinates a bounded run. Host authorizes, commits and reconciles each item. |

### What changed after reviewing 39 requests

The original proposal fit an estimated 13 of 39 workflows on assumed adapters, including four already feasible today. The nine incremental fits depended on users accepting a plugin view. The sample was selected for relevance. None of these numbers measures adoption.

This revision targets **five additional outcomes**. Three need collection presentation in Super Productivity, and two need applying tags to a selection in Zotero. That gives a conditional target of **18 of 39** if the hosts expose the required capabilities. Verify each against the linked request. Color replacement still requires a separate native operation. Scope and evidence for these estimates appear in sections 1 and 5.

Super Productivity already has a [parked AI View Builder prototype](https://github.com/super-productivity/super-productivity/issues/11530). Test whether users value revising and checking behavior on their own data before investing in a complete board renderer.

## What we want to prove

A user can define how the application interprets existing records, adjust that behavior later and see the consequences before turning it on. The application developer exposes facts and permitted operations once. A second user should be able to get materially different behavior from the same integration without a developer editing the host.

Build one end-to-end example in Daymark first. Use Super Productivity and Zotero as independent checks on whether the design generalizes. An external plugin, a hosted service and runtime AI are outside this handoff.

### The walkthrough we should be able to give

Maya opens Daymark and asks for a weekly review.

> Hide completed tasks and anything in Someday. Put tasks with no tags first, then tasks with no due date, then everything else. Within each group, put client work first. I use “renewal” and “proposal” in those titles.

1. The assistant asks whether “proposal” should match “proposals”. Maya chooses whole words, ignoring case. It confirms that a task missing both tags and a due date should appear only under **Missing tags**.
2. Studio shows the proposed behavior, the editable settings and examples including a task that matches both groups. Maya can see why each task landed where it did.
3. Maya previews the draft on her own tasks, approves the checked revision and turns it on. Daymark displays a saved review. Opening the review never changes a task.
4. Later she adds “contract” to her client terms and removes Someday from the exclusions. No new AI call is needed. Studio shows the settings diff, reruns checks and compares the draft with the live view. The live view stays unchanged until she activates the revision.
5. A second user asks for two sections, High priority and Other open tasks, with no project exclusions. The same host contract supports it. This last step distinguishes a reusable integration from a hard-coded weekly review.

The walkthrough is a proposed composition. No single requester asked for all of it.

### Second walkthrough · applying a change once

> On these selected papers, add the tag “Evidence” to yellow highlights. Keep all existing tags. Show me which annotations would change first.

The host resolves the selection to individual annotations. Studio shows their papers, current tags and proposed additions. The researcher can narrow the selection and confirm the exact set of changes. New annotations created later are unaffected. A separate activation flow would be needed to automate future annotations.

### Why these five

- **Read-only evaluation** answers “What should the app show for this record?” Super Productivity users separately requested [unscheduled or planned through today](https://github.com/super-productivity/super-productivity/issues/11930), [project exclusions](https://github.com/super-productivity/super-productivity/issues/12910) and [first matching panel wins](https://github.com/super-productivity/super-productivity/issues/7647). A [native change](https://github.com/super-productivity/super-productivity/pull/12617) targets the first preset. The opportunity is combining and revising criteria.
- **Parameters** answer “Which parts can I change myself?” Project exclusions, search terms and target tags are values users may change repeatedly. Keeping a reviewed program while revising those values is a product hypothesis to test.
- **Text expressions** answer “What exactly counts as a match?” A [Zotero Actions & Tags user](https://github.com/windingwind/zotero-actions-tags/discussions/119#discussioncomment-7011450) asked to add two tags when either of two keywords appears in the title. A [Super Productivity user](https://github.com/super-productivity/super-productivity/issues/10654#issuecomment-7859961279) wanted persistent search combined with other filters. Both can use explicit matching criteria.
- **Impact preview** answers “What would change in my data?” A script already covers some Zotero requests. The advantage worth testing is whether users can safely understand and change behavior without editing a script. Preview is our proposed way to deliver that value, not a measured demand count.
- **Controlled bulk execution** answers “Can I apply the reviewed change to this selection now?” A [Zotero user wants to tag selected items](https://github.com/windingwind/zotero-actions-tags/discussions/212) and [another wants to tag annotations by color](https://github.com/windingwind/zotero-actions-tags/discussions/500). A useful preview still leaves the work undone.

## How the five features fit together

The host gives an evaluation program one task. The program reads the approved parameters, applies explicit text matching and returns a section and rank. The host displays the result. Preview runs the same program over a bounded selection and summarizes the differences before activation.

Hosts can adopt these capabilities in stages. A computed field needs no settings. A before-save decision can use a configurable threshold. A post-save program can use a text predicate. Preview can compare two existing programs even when neither uses parameters. Bulk execution reuses effect preview and has its own confirmation. It never runs as a side effect of opening a view.

## Existing constraints to preserve

The baseline is [Keir Core at 35ae337](https://github.com/rore/keir-core/tree/35ae3372653e5dc70779d24d803771b7e0d62ae0) and [Daymark at 22e0620](https://github.com/rore/keir-demo-app/tree/22e06203855afbd83a20b3e77be7ed62c3a92937). Daymark pins authoring SDK 0.1.2 and Node runtime 0.5.2. An earlier feasibility check used SDK 0.1.1 and synthetic adapters. It demonstrated per-item logic, not any of the proposed product features.

- The host owns identity, scope, permissions, data, lifecycle, native services and UI. Core validates and runs bounded programs. The SDK helps author, explain, test and manage revisions. The AI may propose behavior. It cannot approve or activate it.
- Preserve the exact reviewed program, model and execution inputs that define the customization. Keep variable business records separate from that identity. Retain the existing approval and activation separation, including for mini-apps.
- Retain existing ceilings unless explicitly redesigned. A program can have at most four possible calls and one possible write. Strings are limited to 256 UTF-8 bytes, named scalar lists to 16 elements or a smaller declared maximum. Do not silently truncate.
- Every new construct needs a deterministic explanation, examples with independently fixed expectations, and meaningful altered-program checks where applicable. An error or timeout in an altered program does not prove an example detects the change.

## 1. Read-only evaluation and collection views

**Deliverable** A host may ask an approved program for a typed answer at any time, including when a view opens or data changes. No native operation needs to be pending or committed.

### Why Core needs a contract

Current `EVENT_REPORT` follows a committed operation. `DECISION` controls whether a proposed operation may proceed. A computed field, ranking or section assignment has neither lifecycle. A prior test carried a classification in an event report. That proved the expression could run, but left the meaning of the invocation undefined for ordinary reads.

### Proposed behavior

Add an explicit read-only lifecycle with consumer kind `EVALUATION`. Specify a legal trigger and placement, the identity of the request and subject, and failure behavior together. The existing model only accepts two lifecycle combinations. Adding an enum value alone is insufficient.

The host declares a closed input record, a closed output record, allowed reads and what the result means. A possible Daymark contract follows.

```text
TaskReview
  input    projectId, status, tags, hasDueDate, priority, title
  output   visible: Boolean, section: String, rank: Integer, reason: String
  writes   0
```

These fields belong to this host. A Zotero integration could instead ask for a suggested label and a reason. Core has no built-in concept of panels, papers or priority.

- **Core** rejects every possible write at compilation and admission, including unreachable branches. Allow only declared reads within the existing budget. Return a validated result for a completed invocation. Specify a distinct failure outcome for missing bindings, rejected reads, invalid results and timeouts. A failed evaluation must never be counted as `visible=false`.
- **SDK** exposes the entrypoint during discovery, describes the result in the host’s words, and lets examples assert individual output fields. Support evaluation-only customizations. For mixed mini-apps, preserve one approval and let the host decide when each hook runs.
- **Host** selects authorized records, pins one active revision for the refresh and invokes once per item. The host owns grouping, sorting, refresh, pagination and links to native objects. Show failures separately. If the review is unavailable, leave the normal task list usable.

### Collection behavior belongs outside the per-item program

A program sees one record. A **view definition** tells the host how to present all successful results together. Store that definition alongside the reviewed revision. Let the assistant propose only declared fields, directions and bounds. The SDK should supply validation, a reference implementation for in-memory collections and a plain-language explanation. The host can use an equivalent optimized implementation if it passes the same fixtures.

Offer two grouping modes. A fixed section list supports Maya’s review. A dynamic field supports one group per project without reauthoring when a project is added. In either case, the host provides allowed keys, display labels and ordering. Use stable IDs for identity, a named fallback for missing values and plain text for reasons. No item may appear in multiple groups in this first version.

**Example A · Review by what is missing.** Return one of three section keys in priority order. Missing tags wins over Missing due date, followed by Ready. Sort within each by client rank, then title, then stable task ID. Client rank is 0 and regular rank is 1. If the program returns an unknown visible section, surface an evaluation error.

**Example B · Ten most recent completions per project.** The host exposes completion time and authorized archived records. Use an approved definition like this illustrative one.

```yaml
groupBy: task.projectId
missingGroup: Unassigned
orderWithinGroup:
  - { field: task.completedAt, direction: desc, missing: last }
  - { field: task.title, direction: asc, missing: last }
limitPerGroup: 10
```

The evaluation selects completed tasks. A newly authorized project can produce a new group automatically. The host supplies labels and a deterministic collation. Completion time and archived records are requirements of this second example. Use fixtures where a host does not expose them. Always append a stable unique ID to break ties. Pin sort semantics, including missing values, to the reviewed view. Display both the matched and shown counts.

### Execution order and limits

1. The host fixes the authorized scope, snapshot, logical day and revision. Deduplicate by item ID. Enumerate only records the user can read.
2. Invoke the evaluation per item. Count hidden, failed and visible outcomes separately. Resolve one group for each visible record.
3. Sort each complete group by the ordered keys, then take its first N. Only then paginate the displayed results. Applying N independently on each input page yields incorrect results.
4. Bound work across the entire refresh, including item count, groups, memory, reads and deadline. A display limit does not cap the input scan. If interrupted, label the result incomplete and avoid claiming a definitive top N.

Start with one grouping field, up to three user sort keys plus the ID tie-break, and an optional positive per-group limit capped by the host. The host may set lower bounds. Treat these as initial SDK defaults for discussion. Do not add group operations to the Core expression language.

### New requests to validate

- [All tasks by project, #7353](https://github.com/super-productivity/super-productivity/issues/7353). Dynamic project groups should pick up newly added projects. An optional parameter restricts the selected projects.
- [Secondary sorting, #5487](https://github.com/super-productivity/super-productivity/issues/5487). Sort by planned day, then alphabetically, with a defined policy for missing dates.
- [Keep recent completions, #10484](https://github.com/super-productivity/super-productivity/issues/10484). Include accessible archived tasks and keep the most recent 10 or 20 in the Done section. This needs archive access. It does not change the native Kanban board.

### Acceptance

- An open task missing both tags and a due date appears once under Missing tags. A tagged task with no due date appears under Missing due date. A new project is included unless explicitly excluded.
- A completed task is hidden. A failed evaluation appears in the error count. A read of the same snapshot and revision produces the same grouping, order and reasons.
- Feed records in different page orders. A newly added project appears once. Two projects with 12 and 3 matching items and a limit of 10 show 10 and 3. A late-arriving higher-ranked item displaces the correct earlier one.
- Equal dates sort by title, identical titles by ID. A missing date follows the reviewed missing-value policy. Reject unknown or unauthorized fields, zero or negative limits and excessive key counts before approval.
- A program containing a guarded write fails compilation. Merely opening the view fires no create or completion hooks.
- Java and Node agree on successful results and failure categories. Existing decision and event fixtures retain their behavior.

**Defer** Cross-record queries, arbitrary layouts, custom JavaScript, user-defined joins and changes to native board filters. A host can supply a fact such as the count of incomplete children when it can compute it reliably.

## 2. Typed customization parameters

**Deliverable** Let users edit selected values in a saved customization without rewriting the program or contacting an AI provider. The edited values remain subject to review.

### What the user can change

For Maya, offer a project picker for excluded projects, a list of client terms and a choice of match mode. For Zotero, offer keywords, output tags and an “only when untagged” switch. Changing which condition wins, adding a new operation or changing the type of a setting remains a program edit.

```text
Illustrative declarations for the Daymark review
  excludedProjects   ProjectIds    up to 8 authorized project IDs
  clientTerms        Keywords      up to 8 nonempty strings
  matchMode          MatchMode     WHOLE_WORD or SUBSTRING

Illustrative expression
  input.projectId in params.excludedProjects
```

### Ownership and lifecycle

- **Host** offers allowed types, reference pickers and validation. Resolve “Someday” to a stable project ID. Renaming a project must not silently retarget the setting. If a reference becomes unavailable, identify the stale setting without exposing inaccessible data. Never let parameters supply the authenticated actor, tenant, write key or permission grant.
- **Core** type-checks `params` separately from per-invocation `input` and protected host arguments. The program declares the schema within the host’s allowed types. Reject unknown, missing required, oversized or mistyped values. Materialize defaults when creating a revision. Freeze the validated values for the entire invocation.
- **SDK** derives field descriptions and editor metadata from the schema and host semantics. The host renders the controls. Offer only settings the program actually uses. Save canonical values with the draft, show old and new values in business language, and bind the schema and values to review evidence and execution selection.

A settings-only edit may reuse compiled bytes. It must produce a distinct approval identity. Keep the existing artifact bundle digest meaningful. A separate revision identity can bind that bundle to the parameter schema, resolved values, any view definition and existing execution inputs. Never fetch mutable “latest settings” during an invocation. A mini-app must see one consistent parameter revision across its participating programs.

### Checks after an edit

Run the existing examples with the proposed values. An example that relied on an old value may now have a different intended result. Show that conflict and let the user explicitly revise the example or cancel the edit. Do not copy actual output into expected results. Include a passing and failing match for the new values. A changed setting that no example exercises should appear in the coverage review.

### Acceptance

- Adding “contract” changes a matching task’s rank. The program bytes stay identical. The revision and approval identities change. No provider call occurs.
- Prior approval cannot activate edited values. Competing edits detect a stale revision. Restart and rollback recover the exact approved values, including previously resolved defaults.
- An empty keyword list matches nothing. Unknown settings, an invalid enum, an extra list element or an unauthorized project ID fail with field-specific feedback. The live version continues to run.
- A change to a setting shared by two hooks cannot update just one hook in the active mini-app.

**Prototype decision** Daymark can initially project frozen values into ordinary input fields to test the editor. That still requires immutable revision binding and independent checks. Adopt a first-class namespace when proving portable type checking and reusable settings across hosts. Keep the prototype input convention out of the public language contract.

## 3. Bounded text expressions

**Deliverable** Let a program evaluate explicit text criteria locally with predictable semantics and cost. The user must be able to tell why a value matched.

### Why a portable operation is worth considering

The earlier compiler test rejected direct CEL string containment. A host lookup per word also failed for four terms followed by a tag write. That path needs five possible calls. One host read for the entire list plus one tag write worked. This is a practical fallback and a useful baseline for measuring the value of adding language support.

For a short title already present in the input, matching is a pure expression. A host operation adds integration work and spends call budget. For a long paper title, full text, private fields or language-specific search, the host can keep the data local and expose a bounded read. The authoring assistant must know which option the host supports.

### First expression profile

Start with literal containment and a bounded any-term predicate. The following is proposed expression syntax.

```text
contains(input.title, "proposal")
matchesAny(input.title, params.clientTerms, params.matchMode)
```

Define exact behavior before assigning stable names. Suggested initial rules follow.

- `contains` is case-sensitive literal substring matching. `matchesAny` accepts a declared list of strings and an explicit mode. The two modes in Maya’s example ignore case. Make this visible in review. Keep case sensitivity independent from word boundaries in the design. The [Zotero PLA example](https://forums.zotero.org/discussion/111597/feature-request-search-for-whole-word-and-for-case-sensitive-match) needs exact-case whole words alongside case-insensitive ones. Leave that combination out of the coverage estimate until both runtimes support it.
- Pin one Unicode version and normalization and case-folding algorithm across Java and Node. For example, normalize to NFC, apply default Unicode case folding, then normalize again. Use no process locale. Whole-word mode accepts a single word per term. Treat letters, combining marks, numbers and underscore as word characters. State how punctuation splits words. Reject unsupported terms in this mode with an actionable message.
- Empty input text or an empty list gives false. Reject empty or whitespace-only search terms. Duplicate terms do not multiply actions. Check optional field presence before matching. Reject oversized source values and bound temporary normalized values and total expression work.
- Charge work against the expression budget using text length and term count. Avoid unmetered scans hidden behind a single operator. A pure expression uses no host call. A host-backed matcher remains a declared read.
- Teach the compiler, artifact validator, both runtimes, review generator, provider instructions and example verifier the same operations. Do not enable a broader CEL function set as a shortcut.

### Acceptance

- With the term “heart”, whole-word matching accepts “Heart health” and “heart-related”, and rejects “Heartland”. Substring mode accepts “Heartland”. A test must distinguish the two modes.
- Verify composed and decomposed accented text, Hebrew words, non-Latin punctuation, empty lists and byte boundaries in a shared Java and Node corpus. Include a case where normalization expands the text.
- Four terms plus one simulated add-tags operation stay within the call budget. A title matching two terms causes one update when tags are missing. The adapter preserves existing tags.
- If a title exceeds the input limit, the host uses its declared read or the result is explicitly unavailable. A truncated prefix cannot stand in for the title.

**Next candidates** Prefix checks, trimming and bounded literal replacement address [imported text cleanup](https://github.com/windingwind/zotero-actions-tags/discussions/537). Add them after defining output overflow and replacement limits. General regex, stemming, fuzzy matching, translation and judging a paper’s relevance are outside the initial scope.

## 4. Collection impact preview

**Deliverable** Let a person compare a checked draft with the live customization, or inspect the proposed effects of a one-time action on a defined set of accessible records. Show what would differ, why, and what could not be evaluated.

### Two modes with different meanings

**Evaluation comparison** runs both versions on the same authorized snapshot. For a new view, show the proposed distribution and hidden count. With an active view, distinguish newly visible, newly hidden, moved, reordered, unchanged and failed records. A rank change and a change of section can overlap. Give each item one primary outcome and expose secondary differences in its detail.

For limited groups, compare membership after sorting and limiting. Explain whether an item failed the filter or fell below the display limit. A move from position 11 to 10 is a visible change even if the record itself did not change.

**Simulated effect preview** asks a host-defined hypothetical question, such as “If these items were imported now, which tags would be added?” The host must explicitly offer that scenario and supply all required context. Existing records alone cannot prove what happened at import time. If the host lacks a reliable event or read model, mark the scenario unsupported. Never manufacture a previous state or replay a committed event through live services.

### Processing contract

1. **Host selects scope.** Resolve the authorized user, project or library, record set, snapshot identity and logical time. Provide a bounded iterator or pages and the permitted projection for each record. Recheck access before showing details. Keep record contents out of provider requests and ordinary authoring logs.
2. **SDK fixes the comparison.** Pin candidate and optional active revision, configuration, semantics and scope. Agree on item cap, total deadline, concurrency, cancellation and whether the run is a sample. Individual program limits remain in force. The host still owns traversal and data access.
3. **Run in isolation.** Use the same compiled artifacts as normal execution. Give each side a separate copy of the same initial state. Use snapshot-backed reads and exclusively simulated write adapters. Never pass real write handles, send notifications or consume production idempotency keys. Preserve native ordering within a supported multi-hook scenario.
4. **Compare business outcomes.** The host maps native observations to typed differences, such as an added tag, a section change or a skipped update. The SDK groups them, records counts and offers bounded drill-down. A requested write is not sufficient evidence of a change. An existing tag can make it a no-op.
5. **Report limits.** Display scope, baseline, version, time, coverage, skipped items, failures and whether results are partial or stale. Discard or mark stale results when the revision or scope changes. If consistent comparison is impossible, say so. Do not mix revisions or return an unqualified total.

An illustrative Zotero preview for a new import customization with “only untagged” switched off might read as follows.

> Of 1,240 selected papers, 183 would gain tags, 12 already have all proposed tags, 1,041 do not match and 4 could not be evaluated. No records changed.

### Keep four actions separate

- **Check examples** uses synthetic inputs and independent expected outcomes in the existing SDK verification flow. Keep `observeCase()` isolated from user data.
- **Preview impact** uses an optional, separately authorized host adapter. It can inform review but cannot supply expected results or satisfy approval coverage. Running a preview alone must not reset approval or change the active revision.
- **Activate** selects the approved revision for future invocations. It never changes the existing collection by itself.
- **Apply once** is a separately authorized command for the exact reviewed targets in section 5. A comparison, hypothetical event replay, sample or incomplete scan cannot authorize it.

### Acceptance

- A 100-item sample from 10,000 records is labeled as a sample. Counts reconcile to processed items. Cancellation leaves a partial report with an explicit unprocessed count when known.
- A failed read is never counted as unchanged. A record gaining two tags counts as one changed record. A record that already has both tags is unchanged.
- A mid-run revision change, permission loss or snapshot expiry cannot leak records or silently mix results. An unsupported host offers examples without a misleading preview button.
- Integration tests instrument native writes, network effects, production receipts and provider requests. Every counter remains zero during local preview. After an isolated failure, report each remaining result or count the item as unprocessed.

## 5. Controlled bulk execution

**Deliverable** Let the user apply an approved customization once to an exact selection of existing records, with a trustworthy report of what changed. The unit of execution remains one normal, bounded Keir invocation per target.

### Scope for the first release

Support an explicitly selected set of independent targets and one host-declared, idempotent tag addition per target. Start with one target type and one operation per run. The host can add several tags in one operation if its contract supports it. Prefer a native add-if-absent operation that preserves unrelated tags. The host supplies the target, actor, scope and idempotency key. The program cannot redirect a write to a different item.

- [Tag selected papers, #212](https://github.com/windingwind/zotero-actions-tags/discussions/212). Resolve the selected paper IDs, omit already-tagged papers, then confirm the exact additions. Existing native drag-and-drop covers simple cases.
- [Tag annotations by color, #500](https://github.com/windingwind/zotero-actions-tags/discussions/500). Expand selected papers into authorized annotations. The host supplies annotation type and color. Keir decides whether the approved tag applies. Count annotations separately from parent papers. [An existing script](https://github.com/windingwind/zotero-actions-tags/discussions/577) is a useful comparison.
- [Replace highlight colors, #527](https://github.com/windingwind/zotero-actions-tags/discussions/527). The same coordinator may eventually work, but the host must implement a conditional color update. Exclude it from the initial coverage gain.

### How this fits Keir

Use a dedicated, host-declared manual action. A possible implementation is a committed host request for one target, followed by an ordinary event program that can invoke the approved operation. The request records user intent. The native change has its own receipt. Do not fabricate an import, completion or save event for an old record. Decide the exact hook contract before shipping.

A read-only evaluation result never grants permission to write. A host may reuse a predicate across a future-event program and a manual-action program. Both entrypoints must be declared, described and checked. The host must explicitly support applying to existing records. Disable Apply if the integration only implements hypothetical simulation.

### From selection to receipt

1. **Select.** The user chooses explicit records or a bounded query result. The host resolves and deduplicates stable IDs, checks permissions, captures versions and fixes the time used by any relative conditions. “All matching” must show the actual count. Never silently expand a displayed top ten to the underlying collection.
2. **Preview the manual action.** Run the exact candidate logic with isolated services against every selected target. Capture the intended operation, arguments, relevant prior facts and expected change. Distinguish changes, no-ops, unsupported items and errors. If any item cannot be evaluated, let the user narrow the scope and prepare a fresh complete plan.
3. **Freeze and review.** The host stores a short-lived immutable plan containing the approved program and settings identities, model and semantics versions, actor and workspace, selection, target versions, intended operations and expiry. Show the exact scope, examples, full drill-down and exclusions. Binding approval to a count alone is insufficient.
4. **Confirm Apply once.** Require an approved revision and explicit confirmation of this exact plan. Activation for future events is independent. The server or trusted local host validates the saved plan and confirmation. A browser-supplied list of edits is never authoritative. Changing a selection, value or operation requires another preview. Repeated submission of the same confirmation returns the same run.
5. **Execute.** Recheck current authorization, revision validity and target preconditions. Re-evaluate with fresh facts and compare the attempted operation with the reviewed one before dispatch. The host enforces the version condition atomically with the native update. Skip changed records and require a new preview for them. A newly matching record never joins the run.
6. **Report.** Give each target a durable outcome. Show confirmed changes, no-ops, stale or denied targets, failures with no effect, uncertain outcomes and unstarted items. Give the user a way to inspect permitted records and prepare a fresh plan for unresolved work when safe.

### Responsibility and recovery

**Core** retains the per-invocation limits and [write receipt contract](https://github.com/rore/keir-core/blob/main/docs/specs/runtime.md). No general loop, write limit increase or runtime retry is needed.

**SDK** supplies plan validation, confirmation state, bounded scheduling, progress, cancellation and a summary built from durable per-item outcomes. Provide both reusable components and a convenience API. Assume sequential dispatch initially. Bound the target count, total time and dispatch rate separately from program budgets.

**Host** persists the plan and run ledger, verifies the user and owns the native transaction. Record a stable run ID and item key before dispatch. Bind each key to one target and payload. Use durable native deduplication or authoritative reconciliation. If the integration cannot establish safe recovery, expose preview only.

| Evidence | Required behavior |
| --- | --- |
| No call dispatched | Record why it was skipped or left pending. |
| `CONFIRMED` | Count the commit even if the program subsequently failed. Record the later error separately. Never dispatch it again. |
| `NONE` | The attempted call caused no effect. Distinguish rejection from a transient failure. Do not retry a rejection automatically. |
| `UNKNOWN` or interrupted dispatch | Pause further work in the first release. Reconcile by the same item key. Never infer failure from a timeout or blindly retry. |

Cancellation stops new dispatches. Settle any in-flight operation and keep confirmed changes. On restart, reload the ledger, reconcile interrupted entries, then revalidate remaining work before an explicit resume. Expired plans, lost scope authority or revoked approval stop the run. Never promise a cross-record rollback. A compensating change would need its own reviewed plan.

### Acceptance

- Select 10 papers containing 24 annotations. Eight are yellow and two of those already have Evidence. The preview offers **Apply to 6 annotations**. Confirming changes exactly six targets and preserves other tags. Opening preview or activating a future policy changes zero existing annotations.
- If a seventh eligible annotation appears after preview it stays untouched. If one of the six is edited, the report records five confirmed and one stale. A changed payload is never silently substituted.
- A double click, concurrent submission or crash immediately after commit cannot duplicate a write. Simulate timeout before and after dispatch, a confirmed write followed by a program error and restart with an unknown receipt.
- Cancel after two of six successful sequential operations. The report shows two confirmed and four unstarted. Resume processes only still-authorized, unchanged remaining targets. A second user cannot resume someone else’s run.
- The host prevents recursive self-triggering and describes any native downstream effects before approval. Exclude operations with unsupported cascades. No AI provider receives records or participates in execution.

**Deferred** Unattended jobs, arbitrary cross-record dependencies, deletion, multi-step migrations, cross-device distributed coordination and automatic undo.

## Delivery plan

### First pull request to aim for

Prove a complete read-only Daymark review with no settings editor, text extension or effect preview. Start with a hand-authored program and fixtures, then run the same contract through authoring, review, approval, activation and rendering before calling the feature complete. Reuse the real compiler and runtime. An event report is suitable only for a disposable expression experiment.

Daymark already exposes task status, project, tags, priority, title and optional due time through its task model. Its before-create proposal has a narrower projection. Add a dedicated review input. Derive `hasDueDate` from the task’s due time. Do not invent Super Productivity’s estimates or equate its planned date with Daymark’s due date.

Use these fixtures throughout. Assume the client term is “proposal”, the excluded project is Someday and the default project is Work. All rows except the last two are open Work tasks.

| Task | Tags | Due date | Expected result |
| --- | --- | --- | --- |
| Send proposal | None | Missing | Missing tags, client rank |
| Buy supplies | None | Set | Missing tags, regular rank |
| Review proposals | Work | Missing | Missing due date, regular rank |
| Sign contract | Work | Set | Ready, regular rank |
| Someday project task | None | Missing | Hidden by project |
| Completed task | None | Missing | Hidden by status |

After adding “contract”, Sign contract gains client rank within Ready. After removing the exclusion, the Someday task moves into Missing tags. Neither edit changes the stored tasks. In the first milestone use a fixed exclusion, no text matching and one constant rank. Once the editor works, test removing the exclusion. Add the rank assertions once matching is available.

### Sequence and stop conditions

1. **Evaluation and host view.** Demonstrate two independently authored views on one model. If changing section order or predicates needs plugin code, fix the result contract before expanding.
2. **Parameters and revision binding.** Change project exclusions without AI. Prove that an old approval cannot select new values and that a mini-app cannot mix versions. Add an evaluation comparison on the same fixtures as soon as this works.
3. **Text matching.** Run the same short-text corpus in Daymark and a Zotero-shaped fixture. Compare the portable implementation with one bounded host read. Keep the host approach for data that cannot be projected safely.
4. **Impact preview.** Finish the real-record comparison UI first. Then demonstrate an isolated tag update using a Zotero-shaped adapter. Verify that simulations leave all native stores and services untouched before enabling a real Apply command.
5. **Controlled bulk execution.** Use Daymark’s existing tag-update semantics with a dedicated manual entrypoint targeting selected open tasks. Test in a disposable store. Prove cancellation, restart and uncertain-receipt handling. Repeat with paper and annotation fixtures using the same SDK coordinator. Do not expose Apply on real user data until the host supports conditional writes and recovery.

Start with evaluation and parameters. Prove grouping, secondary ordering and limits on the same Daymark adapter. Evaluation preview can proceed before text matching. Bulk execution depends on complete effect preview, immutable revisions and a trustworthy host ledger.

### Repository work map

- **Core** Start with the [domain model](https://github.com/rore/keir-core/blob/main/docs/specs/domain-model.md), [source and expressions](https://github.com/rore/keir-core/blob/main/docs/specs/language.md), [runtime](https://github.com/rore/keir-core/blob/main/docs/specs/runtime.md) and [compatibility matrix](https://github.com/rore/keir-core/blob/main/docs/specs/compiler-artifact.md). Decide which format versions must advance. Reject unsupported combinations and preserve prior approved bytes.
- **Authoring** Extend [host semantics and program review](https://github.com/rore/keir-core/blob/main/docs/specs/host-semantics.md), [mini-app admission](https://github.com/rore/keir-core/blob/main/docs/specs/mini-app.md) where necessary, and the [SDK](https://github.com/rore/keir-core/blob/main/authoring-sdk/README.md). Expose reusable functions beneath the convenience API. Test both `createAuthoring()` and the separate components Daymark consumes.
- **Daymark** Follow the [source map](https://github.com/rore/keir-demo-app/blob/main/src/README.md), [task model](https://github.com/rore/keir-demo-app/blob/main/extensions/task-effect/numeric/dcm.json) and [lifecycle](https://github.com/rore/keir-demo-app/blob/main/docs/read-extension-lifecycle.md). Add the new catalog entry, semantics, isolated fixtures, approved selection, native view and Studio controls. Keep project permissions and native persistence in Daymark. Cover the full user journey in [browser and integration tests](https://github.com/rore/keir-demo-app/blob/main/tests/README.md).

### Decisions to record before implementation

- Which trigger, placement, invocation identity and error contract represent on-demand evaluation? Decide this before changing schemas.
- Which fields support grouping or sorting, how are missing values and collation handled, and which per-group and scan limits can the host guarantee? Bind the view definition to the revision.
- How will schemas, resolved values and exact review evidence travel together through single-program and mini-app selection? Specify the revision format and rollback behavior before building controls.
- Which text semantics can both runtimes implement identically within the budget? Publish the corpus first. Which hosts can promise snapshot isolation? Advertise each preview mode separately.
- Which host event records a manual request? Define how it binds the approved operation and target, which effects are eligible and how the host can reconcile an interrupted write. Record the exact plan expiry and cancellation rules.

## Definition of success

Maya can complete the walkthrough, a second user can create a different review on the same integration, and a Zotero-shaped fixture can reuse the settings, matching, preview and controlled execution contracts without task-specific code in Core or the SDK. Passing the fixture establishes portability of the contract. Only testing a real plugin with users can establish adoption or resolution of the linked requests.
