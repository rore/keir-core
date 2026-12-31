---
id: "authoring-sdk-host-boundary"
title: "Make Keir authoring reusable across hosts"
status: "in-progress"
priority: "high"
commitment: "committed"
milestone: "Extend host behavior safely"
repo: "keir-core"
---

## Summary

An application should support a new customization within its declared capabilities by changing the request and examples, without adding host authoring code. The [architecture plan](../../docs/internal/authoring-sdk-host-boundary.md) owns the design and exit checks. The [six-milestone demo](response-projection-consumer.md) remains the compatibility baseline.

## In Scope

1. Fix SDK authorization, immutable snapshots, deadlines and comparison. Adopt the corrected comparison in Daymark.
2. Centralize authoring, diagnostics and exact model resolution in the SDK while keeping domain facts in each host.
3. Share settings revisions, evidence and decision controls. Adopt them in Daymark and a paper host.
4. Connect a newly authored, approved manual rule to the existing preview and recoverable execution path on disposable data.
5. Run the complete paper-host journey using exported APIs from installed packages. Remove identifiable duplicate authoring code and update the host guides.

## Out of Scope

New language features, live-provider spending, external integrations, stable package publication and changes to the running local demo.

## Done When

The phased acceptance checks pass and merge. The paper host demonstrates a grouped view, settings edit, comparison and a separately confirmed authored action that recovers after restart. Daymark retains existing behavior, approvals and saved work. Host code still owns native permissions, writes, storage and receipts.

## Notes

Phase 1 is integrated: [SDK safety](../../.agent-workflow/tasks/sdk-host-boundary-safety.md) in Core `9125fbe`, [SDK comparison](../../.agent-workflow/tasks/sdk-host-boundary-comparison.md) in Core `9b8fd25`, and [Daymark adoption](../../.agent-workflow/tasks/daymark-sdk-comparison-adoption.md) in Daymark `1728127`. The exact [hosted Daymark run](https://github.com/rore/keir-demo-app/actions/runs/52935975386/attempts/1) passed in 9m00s including queue and setup. The [main repeat](https://github.com/rore/keir-demo-app/actions/runs/52937403772/attempts/1) passed in 8m37s, with 20m28s summed across jobs. The adopted package retains the historical archives and the runtime, compiler and preparation assets.

The [first Phase 2 slice](../../.agent-workflow/tasks/sdk-host-boundary-authoring.md) merged in Core `5dda33b` and Daymark `c709001` after independent review. It shares authoring guidance and adds an optional, caller-selected wording scope, captured before authorization. Both installed entry paths passed the mutation regressions, and Daymark passed the Personal task-save and JVM lot Studio browser journeys. Daymark's free-form proposals remain reviewable without a wording-only guarantee.

The [exact Daymark main run](https://github.com/rore/keir-demo-app/actions/runs/52944701482/attempts/1) passed 979 Node checks (12 skipped), both Chromium lanes (108 and 317 passed), and all three mandatory JVM cases. It took 11m21s including queue and setup (23m36s summed across jobs), which exceeds the 10m qualification limit. The longer Chromium lane spent 2m18s installing browser dependencies and 8m12s running tests.

The [exact model resolver](../../.agent-workflow/tasks/sdk-exact-model-resolution.md) merged in Core `d5b549b` after independent review. Both installed SDK paths match by digest and hook and reject ambiguity before reading a definition.

[Relationship diagnostics](../../.agent-workflow/tasks/sdk-relationship-diagnostics.md) merged in Core `b5bfc1c` and Daymark `49c23d8` after independent review. The SDK identifies the scoped failed relationship. Daymark keeps its existing explanations and preserves the original offer and saved state on failed retries.

The [relationship-diagnostics Daymark main run](https://github.com/rore/keir-demo-app/actions/runs/52949703126/attempts/1) passed 979 Node checks (12 skipped), both Chromium lanes (108 and 317 passed), and all three mandatory JVM cases on `49c23d8`. It finished within the 10m qualification limit: 9m05s including queue and setup, 20m42s summed across jobs.

[Shared semantics compatibility](../../.agent-workflow/tasks/sdk-semantics-compatibility.md) merged in Core `a141e0d` and Daymark `00978e9` after independent review. With shared authoring preparation absent, Daymark's saved Personal and Team task rules rejected stale decisions, allowed explicitly compatible decisions, and ran their native hooks with no provider calls and unchanged revisions and evidence. Factual host descriptions remain open in Phase 2.

The [exact Daymark semantics run](https://github.com/rore/keir-demo-app/actions/runs/52952054552/attempts/1) passed 979 Node checks (12 skipped), both Chromium lanes (108 and 317 passed), and all three required JVM cases. It finished in 7m54s including queue and setup, with 20m53s summed across jobs.

The first Phase 3 slice, [paper settings revisions](../../.agent-workflow/tasks/paper-settings.md), integrated in Core `026f296` after independent review. An installed, headless paper host authored a grouped view and saved a checked settings draft from exact Live or Draft. The executable bytes and bundle digest stayed identical; new evidence bound the new configuration. The existing Live approval survived until a separate activation. The installed paper and Booking checks passed 10/10, and a late host veto blocked recovery evidence until clearance returned.

The [current-format SDK cutover](https://github.com/rore/keir-core/pull/35) merged at `9080d3e` after independent review and eight hosted checks. The [authored paper action fixture](../../.agent-workflow/tasks/paper-authored-apply.md) merged in Core `b5dd562`. Through installed exports, two requests used the same host contract and produced distinct approved rules, exact previews with zero writes, and two receipts per confirmed run. A fresh process reconciled the untouched original receipt with dispatch disabled, then explicitly resumed. The independent review also verified that a wrong original receipt fails. The Daymark cutover, Daymark settings adoption and shared decision screens still need their own verification.

A disposable Daymark cutover rehearsal retained older database rows and replayed the original receipt keys. A focused restoration passed the original schema-12 cutover assertions and all six Apply once controls. A follow-up prototype restored the last seven missing shared Personal source responses byte for byte and returned six recorded proofs as historical and ineligible. All 32 older stores kept their previously successful reads, refused mutation, and showed no provider calls or saved-row changes through restart. Exact response digests still differ for 23 stores and need review. The published Daymark branch candidate `f2f5af9` does not yet contain these reader fixes or the original retained-store checks. The rehearsal used unpublished packages; final Daymark adoption requires matching releases and qualification of the exact adopting revision.

The exact Daymark baseline `053f5b0` reproduced every frozen response digest. The restored-reader rehearsal matched all 18 saved Personal source and artifact responses on exact content and pins, preserved 11 recorded Personal proof verdicts and seven saved Personal selection IDs and generations, and matched all 70 Team source and proof responses. Ten Team summaries changed only current eligibility. The 12 changed task reactions were pending before either app opened the stores. The old app executed them during startup. The rehearsal preserved their original keys and left them pending without creating outcomes or receipts. The remaining differences include missing Studio checked examples and active-version facts, historical descriptions and labels, and Personal proof summaries. Preserve those facts without granting retired revisions new execution or approval authority.

[Exact Studio comparisons](../../.agent-workflow/tasks/sdk-studio-comparison.md) merged in Core `823d795`. Studio identifies the actual Live, Draft or previous Proposal and shows settings and collection presentation changes independently of rule text. The installed headless lifecycle checks and all three render controls passed. Independent review confirmed the exact values and labels. Daymark adoption and the remaining decision controls are open.

The [current-format decision](../../.agent-workflow/tasks/one-current-version.md#current-decision-verify-the-one-off-migration) keeps old-format handling out of the product. On verified disposable copies, the earlier build supplied all 27 still-accessible historical Personal versions with exact source and artifacts, 24 recorded proofs and 20 approvals. A private read-only export made that history accessible without enabling old execution. Daymark [`38e75a5`](https://github.com/rore/keir-demo-app/actions/runs/52974883878/attempts/1) passed Node, both Chromium lanes and all three JVM cases in 8m57s including queue and setup. It used the rebuilt SDK with the merged Studio fix. The released pair and qualification of the exact adopting commit remain pending.

Collection evidence passed independent review on Core `1d0d5bf`. The installed paper host showed expected and observed membership separately, including a genuine failed check. All 20 inconsistent or incomplete evidence cases withheld the affected membership and preserved Live. The change is held outside the frozen package pair staged for Daymark.
