---
id: "reusable-mini-app-bundles"
title: "Author portable mini-apps from host capabilities"
status: "done"
priority: "high"
commitment: "committed"
milestone: "Author and activate customizations through AI"
repo: "keir-core"
---

## Summary

An admin describes one business policy in plain language. The same Keir authoring agent and Studio flow use the host's declared hooks, operations, permissions and lifecycle facts to choose hooks, write programs and propose independent examples. The admin reviews, approves, turns on and revises the mini-app as one versioned policy.

The agent and Studio must compose policies without presets, policy-specific prompt recipes or hardcoded business patterns. Hosts still define their operations and what those operations guarantee. When the host cannot support or verify part of a request, Studio explains the gap and asks before narrowing it.

## Why

Daymark can package several hooks today. A second host tests both portability of the Core bundle and whether the same authoring flow can compose an unfamiliar policy from a different host's capabilities.

## In Scope

- Turn the verified prototype into a supported Core capability: one portable bundle manifest, validator and expected-versus-observed comparison over existing Keir artifacts, consumable from Java and Node.
- Prove that the shared authoring flow can use another host's declared capabilities without changes to the agent or Studio for that policy. The JVM inventory fixture's execution check stays runnable without a provider.
- Keep permissions, event ordering, real effects, receipts, approval and activation with the host. Carry executable, evidence and activation identities separately.
- Verify configured Daymark Team authoring alongside the JVM inventory case. The [Team delivery record](../../.agent-workflow/tasks/daymark-team-delivery.md#result-review) records that gate.

## Out of Scope

A workflow scheduler, cross-hook transaction, new compiler mode, cross-host deployment, and a universal business language.

## Done When

- [x] One documented command runs inventory from Core on the JVM without Daymark, Node or a provider. Receiving marks lot A for inspection; release of A is refused and release of an unmarked lot succeeds. Suppress only the marker write: release of A succeeds and the unchanged expected refusal fails.
- [x] In the prototype, offline Daymark and JVM inventory use the same portable Core manifest, validator and comparison over host observations. Java and Node agree on shared semantics, with no task-specific branches in Core.
- [x] Ship the supported Core mini-app capability in Java and Node. Verify that Daymark and inventory consume the packaged API and that fixed expectations still detect broken native dependencies.
- [x] On one verified configured Daymark build, the unseeded loan request yields one proposal, separate confirmation, approval and activation, and all native outcomes. A material revision changes the intended outcome, preserves an agreed near miss, and reopens the same examples. A different multi-hook request tests transfer and records its actual coverage.
- [x] Give the same configured agent and Studio flow an unfamiliar multi-hook policy on the inventory host. Supply plain-language intent and the host's declared contract, with no preset, chosen hooks, programs or seeded examples. Verify that the agent creates one reviewable Core mini-app, proposes independent expectations, and that native execution passes them. Break only the dependency and require the unchanged expectations to fail. Inspect the authoring path for policy-specific shortcuts. Report per-hook-only coverage where the whole dependency cannot be verified.

## Notes

The independently reviewed JVM and offline Daymark runs verified the shared prototype without a DCM change. Configured Personal generated examples and full visual acceptance require separate Daymark evidence.

[Core 0.5.1 shipped](https://github.com/rore/keir-core/releases/tag/v0.5.1) after [exact hosted qualification](https://github.com/rore/keir-core/actions/runs/47694541511). Configured inventory v1 started from a blank discussion, passed ordered native checks, was activated through separate decisions, and reopened its saved examples. Suppressing only the marker on the identical authored bundle and case allowed the same lot to release and failed the unchanged refusal assertion. Twelve unmarked control observations stayed fixed. The configured inventory revision exceeded a compiler limit, so v1 stayed active.

The [single-build Daymark Team gate](daymark-composed-business-capabilities.md#team-loan-and-distinct-policy-status) passed on `c67fe34`: blank loan, separate lifecycle decisions, and the native outcomes. The configured material revision changed the cleanup title on an isolated copy, kept the near miss unchanged, and reopened the exact checked examples in independent browser readback at 390px and 1440px. The distinct policy saved per-hook proof; normal Tasks verified the combined behavior. Team is off.
