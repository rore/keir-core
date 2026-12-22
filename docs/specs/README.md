# Keir specification

Use these references when implementing or checking Keir behavior. For a runnable introduction, start with the [quickstart](../quickstart.md).

<a id="current-profile"></a>
<a id="current-behavior"></a>
<a id="current-contract"></a>
## Find a contract

| Question | Reference |
| --- | --- |
| What can an extension say? | [Source language and data flow](language.md) |
| What data, operations and hooks can an application expose? | [Application model](domain-model.md) |
| What do an application's events and operations mean? | [Host semantics](host-semantics.md) |
| How do values, expressions, lists and time behave? | [Expression rules](workflow-expressions.md) |
| What does the compiler produce, and which versions work together? | [Artifacts and compatibility](compiler-artifact.md) |
| How does an application bind operations and invoke an extension? | [Host API](host-model-binding.md) |
| What happens during execution, failure or timeout? | [Runtime contract](runtime.md) |
| How can a rule check an operation before it is saved? | [Pre-operation decisions](pre-operation-decisions.md) |
| How do several extensions work together as one mini-app? | [Mini-app contract](mini-app.md) |
| How are independent simulation cases checked? | [Simulation protocol](single-effect.md#ordered-simulation-protocol-and-acceptance) |

## Compatibility

Use the [exact profile matrix](compiler-artifact.md#source-and-artifact-identity) and the host's installed package pins. A schema describes document shape; it does not establish type correctness, permission or compatibility. Existing approved artifacts retain their exact model and bytes when packages are upgraded.

<a id="numeric-qualification-status"></a>
<a id="descriptor-and-bounded-runtime-evidence"></a>
See [installation](../installation.md) and the [companion catalog](../agents/authoring-companion.md) to select packages and an authoring guide.

<a id="maintaining-a-contract"></a>
For contribution and verification requirements, see [Contributing](../../CONTRIBUTING.md). Earlier contracts and design rationale are in [documentation history](../internal/history/README.md). The [generic hook page](generic-hook-capability-contract.md) only keeps older links working; its rules now live in the pages above.
