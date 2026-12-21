# Internal engineering records

These records support Keir development. Public contracts and product guidance belong in [specs](../specs/README.md) and [agent guides](../agents/README.md).

- [Decisions](decisions/0001-repositories-and-runtimes.md) record accepted choices, including [product direction](decisions/0002-product-proposition-and-evaluation.md) and [restricted CEL and resource limits](decisions/0003-restricted-cel-resource-policy.md).
- [Keir authoring design](keir-authoring-design.md) defines the proposed skill and capability-independent host boundary. [Demo replacement plan](demo-authoring-rewrite.md) covers migration and acceptance.
- [Current workflow](workflow/current-process.md) covers task records, documentation exemptions and direct-main delivery for core and demo.
- [Documentation history](history/README.md) indexes earlier contracts, walkthroughs, design records and the original baseline.

Add supplied design specifications to `design-baseline/public/` and index them there. Do not create another draft-design directory. Keep implementation design and review rationale internal; publish agreed behavioral contracts in the maintained public specifications and identify the baseline sections they supersede.

The [roadmap](../../roadmap/board.md) owns feature state; internal documents are not a parallel tracker. Internal describes audience, not access control.
