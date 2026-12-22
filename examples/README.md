<a id="host-examples"></a>
<a id="run-the-java-and-nodejs-host-examples"></a>
# Keir examples

The Java and Node.js hosts run the same compiled bytes with simulated services. Follow-up and decision examples retain source `/2` and model/artifact `/3`. Numeric stock/quote examples use source `/3` and model/artifact `/4`; build their packages from the same checkout. Numeric support is [published in Core 0.5.0](../docs/releases/core-0.5.0.md); publication is not authority to upgrade a host or transfer existing approvals.

| Example | What it demonstrates |
| --- | --- |
| [Follow-up](node-host/follow-up/source.yaml) | After a task completion commits, read the task and request at most one follow-up write. |
| [Pre-operation decision](node-host/pre-operation/source.yaml) | Read policy before a native operation, return ALLOW or DENY, and block continuation on evaluation failure. |
| [Numeric stock and quote](numeric/README.md) | Request an exact Integer stock shortage or return a Decimal quote with explicit rounding. Includes commands for both hosts. |
| [Two-hook inventory mini-app](java-host/README.md#observe-a-compiled-lot-mini-app-on-jvm-keir-dcm4) | Mark a lot on arrival and block its release, on a Java host. Includes the [semantics document](java-host/lot-verification/semantics.json) that an assistant needs to connect the two. |

## Run both hosts

- [Run in Node.js](../docs/quickstart.md#run-the-precompiled-example)
- [Run in Java](../docs/quickstart.md#run-in-java)

Each follow-up host prints three outcomes. A matching completion creates a follow-up, a completion in another project skips the write, and a lost response leaves the write unconfirmed.

[Run the decision in both languages](../docs/quickstart.md#try-a-pre-operation-decision) to see ALLOWED, DENIED and BLOCKED with separate simulated native-attempt counts. The [walkthrough](../docs/quickstart.md#try-a-pre-operation-decision) explains the host's own commit responsibilities.

## Compile the rule

Read the [model](node-host/follow-up/dcm.json) and [extension source](node-host/follow-up/source.yaml), then [change the follow-up title and compile](../docs/quickstart.md#change-the-extension-and-compile-it).

<a id="guarded-result-scalar-dataflow"></a>
<a id="guarded-result-scalar-dataflow-development-preview"></a>
## Guarded-result scalar dataflow

The [source](../conformance/keir-3/source-guarded-result.json), [model](../conformance/keir-3/dcm-guarded-result.json) and [compiled artifact](../conformance/keir-3/artifact-guarded-result.json) show a conditional create returning the adapter's actual validated reference, or the input reference when skipped. The expression must prove the call's exact Boolean BIND guard; optional scalar fields need a separate presence proof. Failed or uncertain calls never select a successful fallback.

The [shared corpus guide](../conformance/keir-3/README.md) describes the matching guarded READ decision, later-handler and unused-result examples, their independent scenarios, and existing Java/Node execution commands. These domain-neutral fixtures do not run in the task-specific follow-up host. Use the [release checklist](../docs/releasing.md) for the separate shipped-package checks; source and local-package checks do not establish released-package qualification or Daymark adoption.

The matching [edition-8 source guide](../docs/agents/customer-authoring-guide-v8.md) and [companion recipe](../docs/agents/authoring-companion.md#edition-8) require explicit host support for producer `keir-compiler-java/0.4.0`. The [companion index](../docs/agents/authoring-companion.md#edition-8) records the published archive and its unchanged preparation-time metadata. Earlier installed consumers keep their supported versions and companion editions.

## Read the host code

- [Node.js host](node-host/follow-up/run.mjs)
- [Java host](node-host/follow-up/FollowUp.java)
- [Node decision host](node-host/pre-operation/run.mjs)
- [Java decision host](node-host/pre-operation/BeforeOperation.java)

See [Embed Keir](../docs/embedding.md) to adapt the examples to your application. The [retained `/3` corpus](../conformance/keir-3/) and [numeric/retained-authoring `/4` corpus](../conformance/keir-4/) record pinned artifacts and independent expectations; the [conformance index](../conformance/README.md) separates their contracts and historical inputs.
