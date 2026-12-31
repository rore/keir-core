# Instructions for an assistant

An AI model doesn't know the Keir language by itself. Keir publishes the instructions it needs, so an assistant can write extensions that compile.

**Using the [authoring SDK](../../authoring-sdk/README.md)? You can skip this page.** The SDK includes matching instructions and loads them for you.

| Your assistant | Give it |
| --- | --- |
| Prepares proposals inside a Node.js application | [The preparation packet](#the-preparation-packet): instructions, a proposal tool with typed fields, and code that describes and checks a proposal |
| Anything else that writes Keir source | [The language pages](#any-other-assistant) |

Neither one gives the assistant any permissions. Your application supplies the model, the tools and the approval flow.

## The preparation packet

It's part of the authoring SDK. You can use it without the rest of the SDK.

### Load the preparation packet

```js
import { loadPreparationPacket, readPackagedPreparationPacket } from '@keir/authoring/preparation-packet';

const options = { shared: true };   // see the table below
const files = await readPackagedPreparationPacket(options);
const packet = files && await loadPreparationPacket(files, options);
if (!packet) throw new Error('The assistant instructions are missing or changed');
```

Choose `options` for your [model](../specs/compiler-artifact.md#source-and-artifact-identity):

| Your model | `options` |
| --- | --- |
| `keir-dcm/4` | `{ shared: true }` |
| `keir-dcm/4` with read-only evaluations | `{ shared: true, evaluation: true }`. For grouped views, add `collection: true` |
| `keir-dcm/6` | `{ shared: true, settings: true, evaluation: true, collection: 'v12' }` |

These options aren't released yet. With SDK 0.1.2, call both functions without options.

`packet.instructions` is the text for the assistant, and the functions below are on `packet`. `packet.manifestDigest` identifies the instructions that you loaded.

With each proposal, save the `preparation` value that `preparePublishedMiniApp` from `@keir/authoring/mini-app-preparation` returns. It names the instructions and checks that this proposal was made with, and can differ from `packet.manifestDigest`.

### Build the proposal tool

1. Check your [semantics document](../specs/host-semantics.md) with `readHostSemantics`. It returns the filtered `entries` and `semantics` to use from here on, so the assistant can name only what you published and described.
2. Build the tool with `prepareCandidateTool(isolation, entries, { snapshot, base })`. With `snapshot` and `base`, the assistant doesn't have to copy those values.
3. Give the assistant the instructions, the entries and the filtered semantics.
4. Read its call with `readCandidate(args, isolation, entries)`.

`isolation` describes how your application runs a proposal's examples:

| Field | Content |
| --- | --- |
| `initial` | A schema for the facts an example starts with |
| `operations` | For each action: its `id`, its `input` schema and the `observation` schema for what can be seen afterwards |
| `facts` | Plain statements about how examples run, such as that a valid write always succeeds there. Facts about real use belong in the semantics document |

Use closed object schemas, so the assistant gets a typed field for each value. A schema that the tool can't express becomes a JSON text field.

If an observation is either absent or complete, such as the details of a task that may not have been created, declare it as `anyOf` with an empty closed object and the full object. The assistant then can't leave out one field.

### Correct a proposal

Allow at most two AI requests for each message. The second one may do only one thing:

| Problem | What the second request may change | Check it with |
| --- | --- | --- |
| A diagnosed error | Only the reported place | `correctsOnly(path, before, after)` |
| Missing examples | Nothing existing. It adds examples at the end | `correctsOnly(path, before, after)` |
| Only unchanged saved examples fail, because the request changed their result | Only those examples | `replacesOnly(ids, before, after)` |

A difference between expected and actual results is never a reason for a general rewrite. Show the person every changed or removed example before they confirm.

## Any other assistant

Give it these files from the Keir version you use:

1. [The language](../specs/language.md) and [the exact rules for expressions](../specs/workflow-expressions.md)
2. Your model, and a plain description of what each event and operation means in your application
3. [The examples](../../examples/README.md) that are closest to your use

Let it run the [compiler](../../compiler-java/README.md) and read the errors. The compiler decides whether the source is valid, not the assistant.
