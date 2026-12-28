---
id: "response-projection-consumer"
title: "Saved reviews, editable rules and controlled actions on existing records"
status: "in-progress"
priority: "low"
commitment: "committed"
milestone: "Extend host behavior safely"
repo: "keir-core"
---

## Summary

A person can save a review of existing records, change its settings without AI, and preview the impact before turning on a revision. They can also run a separately confirmed, recoverable action on an exact selection. Build one continuous Daymark demo, then prove that the same contracts work with independent task and paper fixtures.

The [technical brief](../../docs/internal/user-defined-workflows.md) owns contract decisions, implementation details and test cases. This card owns the delivery sequence and acceptance.

## In Scope

- **Read-only evaluation and collection views.** Core evaluates one authorized record and returns a bounded typed result. The SDK validates and explains the reviewed view definition. The host validates results, groups and orders records, and reports completeness. Keep this contract distinct from ordinary `DISPLAY`, operation gates and native writes.
- **Typed settings.** Bind the reviewed schema and resolved values, program bundle, view definition and execution inputs to an immutable revision. A settings-only edit keeps program bytes identical and requires its own evidence and approval.
- **Bounded text.** Deliver explicit literal containment and bounded any-term matching with shared Java and Node semantics and cost limits.
- **Impact preview.** Compare Live and Draft on the same authorized snapshot or simulate a supported effect in isolation. Label partial, stale or sampled results and show failures separately.
- **Apply once.** The SDK coordinates bounded runs. The host owns identity, permissions, target versions, durable claims, native changes and receipt reconciliation. Confirm an immutable plan separately from activation and pause on uncertainty.

## Out of Scope

Arbitrary queries, layouts, maps, unbounded sorting or regex, changes to native boards, protected-state mutation, destructive bulk operations, unattended jobs, automatic undo, and external plugins or services. Fixture results establish portability. A real integration must separately prove its own host guarantees.

## Done When

Continue through all six checkpoints. Each needs automated checks, updated documentation, a verified update to the usual local Daymark demo, and independent live authoring through normal Studio and Tasks. Trials, usage data and external integrations are not prerequisites.

| Checkpoint | Demo and acceptance |
| --- | --- |
| 1. Saved Personal review and preview | Two accounts author materially different reviews through the same Daymark integration. The weekly review hides completed and excluded tasks; a task missing both tags and due date appears only in the first matching section. Preview on authorized tasks is read-only, checked examples catch wrong output and precedence, and only **Turn on** replaces Live. Verify the Studio-to-Tasks journey at desktop and mobile widths and keep Tasks usable when the review is unavailable. |
| 2. Typed settings and Live/Draft diff | Remove an excluded project without AI and show its tasks entering the draft review on the same snapshot. Program bytes are identical. Stale edits and approvals fail; fixed expectations cannot silently change. Restart and rollback recover the exact values, and a multi-hook fixture cannot mix settings revisions. Compare visible, hidden, moved, reordered, unchanged and failed records. |
| 3. Grouping, ordering and limits | Group by project and show the latest ten completions per group, using completion time, title and stable ID. Groups with 12 and 3 matches show 10 and 3 regardless of input page order; new projects, ties, missing values and late higher-ranked records are covered. Report matched and displayed counts. An incomplete scan cannot claim a final top ten. |
| 4. Portable bounded text | Put client work first with whole-word and substring criteria that differ on a plural. Change terms without AI. Java and Node agree on shared accent, Hebrew, punctuation, normalization and byte-limit cases. Preserve the 256-byte limit; use a declared bounded host read or show unavailable for oversize text. Several matching terms still cause at most one tag update. |
| 5. Isolated effect preview | Preview a tag addition on selected tasks and on paper and annotation fixtures. Report changes, no-ops, exclusions, failures and unprocessed targets. Test the tag limit, cancellation, lost permissions and snapshot expiry. The same artifacts run with simulated writes: native writes, external effects, production receipts and provider requests all stay at zero. Sampled, stale, hypothetical or incomplete previews cannot authorize Apply. |
| 6. Recoverable Apply once | On disposable data, confirm one reviewed tag-addition operation per target. Cancel after two commits, restart, reconcile and explicitly resume. In the annotation fixture, 10 papers and 24 annotations yield eight yellow highlights, two already tagged and six additions. An edited target is stale and a new match stays untouched. Concurrency, expired authority, lost replies and a crash after commit must not duplicate or redirect a write. Preserve `CONFIRMED`, `NONE` and `UNKNOWN` and reconcile by the original key before continuing. |

**Packaged host readiness:** Install fresh Core and SDK packages and verify the same artifacts and failure behavior in Java and Node. Exercise both `createAuthoring()` and the separate components Daymark uses. Ship a host integration guide, compatibility matrix, adapter examples and reusable acceptance fixtures. Daymark runs all six checkpoints and preserves existing automation through migration and rollback. A Super Productivity-shaped fixture covers project grouping, planned-date sorting and authorized archived completions. A Zotero-shaped fixture covers settings, text, preview and interrupted tag application through the same SDK. Keep runtime independent of authoring and React.

**Next checkpoint:** Define the typed settings contract and the Live/Draft comparison on a shared authorized snapshot. Preserve identical program bytes for value-only edits and bind each revision's exact values to its evidence and approval.

## Notes

**Dependency:** [Bounded expression foundation](enrich-followup-expressions.md).

**Design input:** [Response transformation, sections 6.5 and 13D](../../docs/internal/design-baseline/public/host-integration-and-hook-contracts-v0.5.md); [Focus-list example, section 4C](../../docs/internal/design-baseline/public/task-management-poc.md).

Milestone 1's [corrected Daymark build](https://github.com/rore/keir-demo-app/commit/01548370aa1d393e9ca8739c95e5fc009d091677) is on the usual local demo with a verified backup. Live acceptance is on hold on supported requests that did not reach a usable draft. The first-use review covers finding, understanding, creating, previewing and editing a task view, including a clear name. The [Work Record](../../.agent-workflow/tasks/saved-personal-review.md) owns this evidence. Package publication is separate.

Claude's first-use review confirmed that the entry looks like a label inside one project, setup suggests unrelated automation rules, and preview is buried behind a technical description. The redesign puts **Task view** alongside Personal projects, explains the scope on entry and leads from a plain-language request to a checked preview on real tasks. Approval and putting the view in use remain separate decisions.
