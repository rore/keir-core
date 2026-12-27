---
id: "authoring-sdk-pilot"
title: "Reuse Daymark authoring and Studio in a Seerr pilot"
status: "done"
priority: "medium"
commitment: "committed"
milestone: "Author and activate customizations through AI"
repo: "keir-core"
---

## Summary

Daymark and a local Seerr pilot share the authoring flow and Studio through `@keir/authoring` `0.1.0`, published with [Core 0.5.2](https://github.com/rore/keir-core/releases/tag/v0.5.2). The pilot covers request creation only. Seerr supplies its own host declarations and owns its native behavior and permissions.

## Done When

The [first pilot](../../.agent-workflow/tasks/authoring-sdk-pilot.md#result-review) proved that both hosts could share the package. The [Core release](../../.agent-workflow/tasks/core-authoring-sdk-release.md#integration) moved it to Core and verified that Daymark and local Seerr consume the same published bytes. Daymark passed hosted CI and kept the original receipt and native behavior of an earlier Team revision.

With scripted replies and the real compiler and runtime, the Seerr admin checked, approved and activated both policy revisions. Raising the cutoff from 6 to 7 blocked a request that was previously allowed to submit. Missing or stale selections stopped creation before any save or subscriber dispatch. Both revisions passed in Chromium with CSRF and OpenAPI validation enabled.

## Authoring SDK 0.1.1

[Authoring SDK 0.1.1](https://github.com/rore/keir-core/releases/tag/authoring-sdk-v0.1.1) moves spending policy to the host and keeps the Core 0.5.2 compiler, runtime and preparation packet. Daymark's adoption preserves its configured cap and uncertain holds. The local Seerr pilot keeps existing selections and receipts and isolates policy writes from native request transactions. See the [delivery record](../../.agent-workflow/tasks/authoring-sdk-simplification.md#delivery).

Daymark's backed rollout preserved saved work and settings. Independent live acceptance passed both Personal and Team journeys and a material revision in each, with all pre-existing active selections preserved.

## Stabilization follow-up

The [stabilization plan](../../docs/internal/authoring-sdk-stabilization.md) protects the active selection during draft edits, aligns saved status with execution, and lets Daymark prepare an eligible unsaved proposal again from its discussion. Booking, Daymark Personal and Team, and local Seerr qualified the same published [Authoring SDK 0.1.2](https://github.com/rore/keir-core/releases/tag/authoring-sdk-v0.1.2) archive. The Equipment loans recovery made zero provider calls on desktop and mobile copies. Independent review findings were resolved. See the [Work Record](../../.agent-workflow/tasks/authoring-sdk-stabilization.md) for hosted CI, rollout and live acceptance.

## Out of Scope

Other Seerr actions, live-provider qualification, live deployment, upstream Seerr submission and registry publication remain outside the pilot. This pilot supersedes the document-review proposal as the embedding proof for the delivered [Daymark Studio design](extension-studio-design.md).
