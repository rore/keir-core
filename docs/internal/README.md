# Internal engineering records

These records support Keir development. Public contracts and product guidance belong in [specs](../specs/README.md) and [agent guides](../agents/README.md).

- [Decisions](decisions/0001-repositories-and-runtimes.md) record accepted choices, including [product direction](decisions/0002-product-proposition-and-evaluation.md) and [restricted CEL and resource limits](decisions/0003-restricted-cel-resource-policy.md).
- [Keir authoring design](keir-authoring-design.md) defines the skill and the capability-independent host boundary. [Demo replacement plan](demo-authoring-rewrite.md) covers migration and acceptance.
- [How to verify a Daymark build](daymark-studio-journey-and-verification.md), and the latest live acceptance run of AI authoring: [cases](authoring-live-acceptance-cases-6.md) ([as data](authoring-live-acceptance-cases-6.json)) and [transcript](authoring-live-acceptance-transcript-6.json).
- [Current workflow](workflow/current-process.md) covers task records, documentation exemptions and direct-main delivery for core and demo.
- [Design baseline](design-baseline/README.md) holds the original design input for roadmap items that aren't built yet. Current specifications take precedence.

Add supplied design specifications to `design-baseline/public/` and index them there. Do not create another draft-design directory. Remove a proposal once it's delivered; Git keeps it.

The [roadmap](../../roadmap/board.md) owns feature state; internal documents are not a parallel tracker. Internal describes audience, not access control.
