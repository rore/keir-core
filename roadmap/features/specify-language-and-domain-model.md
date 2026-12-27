---
id: specify-language-and-domain-model
title: Specify the initial language and domain capability model
status: done
priority: high
commitment: committed
milestone: Execute extensions in Java and Node
repo: keir-core
---

## Summary

Turn relevant baseline drafts into maintained public specifications for the first supported language and domain capability model, with conformance examples and guidance for both product agent personas.

## Why

Drafts contain unresolved choices and overlapping terminology. Implementations and agents need one explicit contract distinguishing proposals, reviewed rules and verified support.

## In Scope

Review the initial subset's language and DCM drafts, resolve or bound gaps, and define syntax, types, call/dataflow rules, host bindings, effects, errors, compatibility and the restricted CEL profile. Publish under `docs/specs/`, identify superseded baseline sections and align schemas and valid/invalid examples. Refine both product agent guides and authoring/discovery requirements as contracts mature. Runtime experiments feed back into the specification; no whole-system design freeze.

## Out of Scope

Claiming production readiness from document review alone, implementing every proposed feature, a frozen-catalog product-value study, shipping autonomous agents in core, or packaging skills before contracts exist.

## Done When

- Maintained language/DCM specifications define the supported subset, rejection/error semantics and deferred constructs.
- The reviewed contract identifies host authority and distinguishes host-assistant proposals from customer authoring.
- Schemas and valid/invalid examples agree with written rules and identify required executable verification.
- Both agent guides explain task, authorized inputs/actions, required tools and approval boundaries without duplicating normative rules.
- Portable-core implementation can reference the contracts and report conformance; runtime/host guarantees require evidence.

## Notes

Original inputs remain in [the internal baseline](../../docs/internal/design-baseline/README.md). The [specification index](../../docs/specs/README.md) records contract status. This is engineering specification work, not proof of product value.

The architect completed a full source review in [the planning review](https://github.com/rore/keir-core/blob/8b82313/docs/internal/development-plan-review.md); that is a planning contribution, not completion of these specifications. Start with the contracts needed by [the read-only demonstration](portable-core-first-slice.md), then extend them for [one guarded effect](single-effect-followup.md). Do not require the full proposed language/DCM to be specified before starting the first runnable implementation. Later features update the same maintained contracts rather than copying them.

### Contract progress

The read-and-decide subset is defined in public specifications, both agent guides and a focused [implementation handoff](https://github.com/rore/keir-core/blob/8b82313/docs/internal/read-and-decide-design.md). Broader language/DCM requirements remain open; proposed contracts and verified implementation support remain distinct.

Contract checkpoint reviewed and integrated as `b9e20b9`, `827ac7b` and `4f56279`. Five maintained specifications, both agent walkthroughs and the focused handoff now define the implementation candidate. Manager checks passed for nine files' local link targets, sample DCM parsing and host/READ/DISPLAY boundaries. Required-value validation precedes protobuf projection; externally held expected digest anchors sample admission; authorization failures and host monotonic millisecond deadlines have explicit behavior. The initial read-profile contracts now have compiler, Java/Node shared conformance, packaged hosts and measured boundary regressions; see the [local verification](portable-core-first-slice.md#current-execution). Both assistant guides identify the working core APIs and future host-owned tools. Broader language additions mature through their owning features rather than reopening already verified rules.
