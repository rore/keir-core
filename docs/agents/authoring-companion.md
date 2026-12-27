# Instructions for an assistant

<a id="semantic-references"></a>
An AI model doesn't know the Keir language by itself. Keir publishes the instructions it needs, so an assistant can write extensions that compile.

**Using the [authoring SDK](../../authoring-sdk/README.md)? You can skip this page.** The SDK includes matching instructions and loads them for you.

There are two sets. They have separate edition numbers, so edition 3 of one isn't older than edition 9 of the other.

| | Preparation packet | Authoring companion |
| --- | --- | --- |
| **Use it for** | An assistant inside your application that prepares proposals for people | Any assistant or tool that writes Keir source |
| **It contains** | Instructions, a proposal tool with typed fields, and code that describes and checks a proposal | A language guide, schemas and examples |
| **For Core 0.5.0 to 0.5.2** | [Edition 3](#stage-the-edition-3-preparation-packet) | [Edition 9](#choose-an-edition) |

Neither one gives the assistant any permissions. Your application supplies the model, the tools and the approval flow.

<a id="stage-the-edition-2-preparation-packet"></a>
<a id="stage-the-edition-3-preparation-packet"></a>
## The preparation packet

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
## The authoring companion

Edition 9 matches Core 0.5.0, 0.5.1 and 0.5.2, which share one compiler contract.

1. Download `keir-authoring-companion-v9.zip` and its `.sha256` file from [Core 0.5.0](https://github.com/rore/keir-core/releases/tag/v0.5.0). Later releases don't include it again.
2. Check the archive before you extract or load it. In a copy of the Keir repository, set `ARCHIVE` to the file and `PIN` to the published hash:

   ```sh
   python scripts/authoring-companion.py verify "$ARCHIVE" --version 9 --sha256 "$PIN"
   ```

3. Load the [guide](customer-authoring-guide-v9.md) that the manifest names. Give the assistant your model and tools separately.

Some files inside the archives still say `candidate`, because released files are never edited. This page says what is current.

<a id="verify-before-loading"></a>
<a id="development-edition-8"></a>
<a id="edition-8"></a>
<a id="qualified-candidate-edition-8"></a>
<a id="qualified-candidate-edition-9"></a>
<a id="licensed-candidate-edition-7"></a>
<a id="licensed-candidate-edition-6"></a>
## Earlier versions

Use these only if your application is pinned to an older Keir version.

| Core version | Companion |
| --- | --- |
| 0.4.0 | [Edition 8](customer-authoring-guide-v8.md), published with [Core 0.4.0](https://github.com/rore/keir-core/releases/tag/v0.4.0) |
| 0.3.1 | [Edition 7](customer-authoring-guide-v7.md), published with [Core 0.3.1](https://github.com/rore/keir-core/releases/tag/v0.3.1) |
| 0.3.0 | [Edition 5](customer-authoring-guide-v5.md), published with [Core 0.3.0](https://github.com/rore/keir-core/releases/tag/v0.3.0). [Edition 6](customer-authoring-guide-v6.md) was never published |
| 0.2.0 | [Edition 4](customer-authoring-guide-v4.md) |
| 0.1.0 | [Edition 3](customer-authoring-guide-v3.md) |

Editions 1 and 2 describe earlier previews. The [compatibility matrix](../specs/compiler-artifact.md#source-and-artifact-identity) has the exact versions.

For an earlier preparation packet, [edition 2](keir-authoring-skill-v2.md) uses the same export command with `keir-authoring-skill-v2.json`, `keir-authoring-skill-v2.md` and `prepare-candidate.mjs`, without `host-semantics.mjs` and `review.mjs`. [Edition 1](keir-authoring-skill-v1.md) only handled discussion.

<a id="build-and-verify-the-effect4-authoring-companion"></a>
<a id="build-and-verify-the-authoring-companion"></a>
<a id="build-from-committed-inputs"></a>
<a id="record-release-assets"></a>
<a id="reproduce-historical-edition-4"></a>
**For contributors:** [how to rebuild an edition, with its exact hashes](../releases/source-provenance.md#authoring-companion-reproduction).
