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

The [SDK safety slice](../../.agent-workflow/tasks/sdk-host-boundary-safety.md) merged in Core `9125fbe`. The separate [Daymark first-use correction](response-projection-consumer.md#first-use-follow-up) is integrated, so Daymark can adopt the comparison changes as soon as the SDK comparison slice is verified. Later phases depend on those combined changes and reuse the independent fixtures and package checks.
