# Instructions for an assistant

<a id="semantic-references"></a>
An AI model doesn't know the Keir language by itself. Keir publishes the instructions it needs, so an assistant can write extensions that compile.

**Using the [authoring SDK](../../authoring-sdk/README.md)? You can skip this page.** The SDK includes matching instructions and loads them for you.

There are two sets. They have separate edition numbers, so edition 3 of one isn't older than edition 9 of the other.

| | Preparation packet | Authoring companion |
| --- | --- | --- |
| **Use it for** | An assistant inside your application that prepares proposals for people | Any assistant or tool that writes Keir source |
| **It contains** | Instructions, a proposal tool with typed fields, and code that describes and checks a proposal | A language guide, schemas and examples |
| **Current** | [Edition 3](#stage-the-edition-3-preparation-packet), for Core 0.5.2 | [Edition 9](#choose-an-edition), for the language in Core 0.5 |

Neither one gives the assistant any permissions. Your application supplies the model, the tools and the approval flow.

<a id="stage-the-edition-3-preparation-packet"></a>
## The preparation packet

It targets source `keir/3`, model `keir-dcm/4` and [mini-app](../specs/mini-app.md) `keir-mini-app/1`. Use it with Core 0.5.2.

Export it from a copy of the Keir repository. Set `REVISION` to the commit that you pin:

```sh
git -c core.autocrlf=false archive --format=zip --output=keir-preparation-v3.zip "$REVISION" -- \
  docs/agents/keir-authoring-skill-v3.json docs/agents/keir-authoring-skill-v3.md \
  docs/specs/language.md authoring/prepare-candidate-v3.mjs authoring/host-semantics.mjs \
  authoring/review.mjs
```

Extract it without changing paths or line endings, and check each file against the manifest.

| File | Purpose |
| --- | --- |
| [keir-authoring-skill-v3.md](keir-authoring-skill-v3.md) | The instructions for the assistant. They are the same for every application |
| [keir-authoring-skill-v3.json](keir-authoring-skill-v3.json) | The manifest: the size and hash of each file, and the supported versions |
| [language.md](../specs/language.md) | The language reference that the assistant receives with the instructions |
| [prepare-candidate-v3.mjs](../../authoring/prepare-candidate-v3.mjs) | Builds and reads the `prepare_candidate` tool |
| [host-semantics.mjs](../../authoring/host-semantics.mjs) | Checks your semantics document |
| [review.mjs](../../authoring/review.mjs) | [Describes an extension](../specs/host-semantics.md#describe-a-program) for people, and [checks what its examples show](../specs/host-semantics.md#check-what-the-examples-show) |

### Build the proposal tool

1. Check your [semantics document](../specs/host-semantics.md) with `readHostSemantics`. Use the entries it returns, so the assistant can name only what you published and described.
2. Build the tool with `prepareCandidateTool(isolation, entries, { snapshot, base })`. With `snapshot` and `base`, the assistant doesn't have to copy those values.
3. Give the assistant the instructions, the language reference, the entries and the filtered document as `semantics`.
4. Read its call with `readCandidate(args, isolation)`.

`isolation` describes how your application runs a proposal's examples:

| Field | Content |
| --- | --- |
| `initial` | A schema for the facts an example starts with |
| `operations` | For each action: its `id`, its `input` schema and the `observation` schema for what can be seen afterwards |
| `facts` | Plain statements about how examples run, such as that a valid write always succeeds there. Facts about real use belong in the semantics document |

For current authoring, use the [versioned conversation instructions](keir-authoring-conversation-v1.md) in place of the old edition-3 instructions. For new evaluations, also use the [edition-6 instructions](keir-evaluation-v6.md) in place of edition 4's prose. Keep the matching language reference and verified packet assets. The SDK's `loadPreparationPacket(bytes, { current: true })` verifies these inputs and assembles the instructions. Read the matching asset set with `{ current: true, evaluation: true }` for evaluation, or `{ current: true }` for older models. Keep editions 3 and 4 intact for existing work.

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

<a id="choose-an-edition"></a>
<a id="verify-before-loading"></a>
## The authoring companion

Edition 9 describes the language that Core 0.5.0, 0.5.1 and 0.5.2 share. Its archive was built and tested with Core 0.5.0, so its manifest names that version.

1. Download `keir-authoring-companion-v9.zip` and its `.sha256` file from [Core 0.5.0](https://github.com/rore/keir-core/releases/tag/v0.5.0). Later releases don't include it again.
2. Check the archive before you extract or load it. In a copy of the Keir repository, set `ARCHIVE` to the file and `PIN` to the published hash:

   ```sh
   python scripts/authoring-companion.py verify "$ARCHIVE" --version 9 --sha256 "$PIN"
   ```

3. Load the [guide](customer-authoring-guide-v9.md) that the manifest names. Give the assistant your model and tools separately.

Some files inside the archive still say `candidate`, because released files are never edited. This page says what is current.
