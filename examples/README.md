# Keir examples

Each example has a small host with simulated services, so nothing real is changed.

| Example | What it shows | Run it |
| --- | --- | --- |
| **Follow-up** | After a task is completed, read it and create at most one follow-up | [Node.js](../docs/quickstart.md#run-the-example) · [Java](../docs/quickstart.md#run-in-java) |
| **Decision before saving** | Read a policy, then allow or deny. A failed check also stops the save | [Node.js and Java](../docs/quickstart.md#try-a-pre-operation-decision) |
| **Authoring** | A person describes a rule for a booking app, checks it, approves it and turns it on. Uses the [authoring SDK](../authoring-sdk/README.md) | [Node.js](../authoring-sdk/README.md#run-the-example) |
| **Stock and quote** | Exact numbers: order what's missing, or calculate a discount with a chosen rounding | [Node.js and Java](numeric/README.md) |
| **Inventory mini-app** | Two extensions that work together: one marks a batch when it arrives, the other blocks its release | [Java](java-host/README.md#run-the-two-hook-inventory-fixture) |

These two are automated tests. They're the best code to read for features that aren't released yet:

| Test | What it shows |
| --- | --- |
| [Planned tasks](authoring/planned-tasks-collection.test.mjs) | A read-only evaluation for each task, then groups, sorting and a limit. See [Show a saved view](../authoring-sdk/README.md#show-a-saved-view) |
| [Reading list](authoring/paper-review.test.mjs) | Settings, text matching, and a [preview of changes](../authoring-sdk/README.md#preview-changes-and-apply-them) that are then applied safely |

Start with the follow-up. [Inside Keir](../docs/inside-keir.md) explains its source line by line.

<a id="run-both-hosts"></a>
## Read the code

| Example | Model | Extension | Host |
| --- | --- | --- | --- |
| Follow-up | [dcm.json](node-host/follow-up/dcm.json) | [source.yaml](node-host/follow-up/source.yaml) | [Node.js](node-host/follow-up/run.mjs) · [Java](node-host/follow-up/FollowUp.java) |
| Decision | [dcm.json](node-host/pre-operation/dcm.json) | [source.yaml](node-host/pre-operation/source.yaml) | [Node.js](node-host/pre-operation/run.mjs) · [Java](node-host/pre-operation/BeforeOperation.java) |
| Authoring | [model.json](authoring/model.json) and [semantics.json](authoring/semantics.json) | Written by the assistant | [host.mjs](authoring/host.mjs) and [run.mjs](authoring/run.mjs) |

To use this in your own application, continue with [Embed Keir](../docs/embedding.md).

<a id="compile-the-rule"></a>
## Compile an extension

[Change the follow-up title and compile it](../docs/quickstart.md#change-the-extension-and-compile-it).

## More test cases

The [conformance files](../conformance/README.md) are for people who work on Keir. They hold the models, sources, compiled artifacts and expected results that both runtimes must match.
