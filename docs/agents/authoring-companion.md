# Choose an authoring packet

<a id="semantic-references"></a>
An authoring packet gives an AI assistant what it needs to write Keir extensions: language instructions, schemas and examples. Use the one that matches your Keir version. Your application supplies the model, tools and approval flow.

## Choose an edition

| Host packages/profile | Guide | Availability |
| --- | --- | --- |
| Core 0.5.0 and 0.5.1, numeric source/model `3/4` or retained `2/3` | [Edition 9](customer-authoring-guide-v9.md) | Corrected packet published with [Core 0.5.0](https://github.com/rore/keir-core/releases/tag/v0.5.0). Core 0.5.1 uses the same compiler contract and has no packet of its own. [Exact packet/source record](../releases/core-0.5.0.md). |
| <a id="development-edition-8"></a> <a id="edition-8"></a> <a id="qualified-candidate-edition-8"></a> Core 0.4.0 | [Edition 8](customer-authoring-guide-v8.md) | Archive published with [Core 0.4.0](https://github.com/rore/keir-core/releases/tag/v0.4.0). |
| <a id="licensed-candidate-edition-7"></a> Core 0.3.1 | [Edition 7](customer-authoring-guide-v7.md) | Archive published with [Core 0.3.1](https://github.com/rore/keir-core/releases/tag/v0.3.1). |
| Core 0.3.0 | [Edition 5](customer-authoring-guide-v5.md) | Published with [Core 0.3.0](https://github.com/rore/keir-core/releases/tag/v0.3.0). <a id="licensed-candidate-edition-6"></a> [Edition 6](customer-authoring-guide-v6.md) is a separate unpublished licensed source candidate. |
| Core 0.2.0 | [Edition 4](customer-authoring-guide-v4.md) | Published; matching historical contract. |
| Core 0.1.0 | [Edition 3](customer-authoring-guide-v3.md) | Historical; use only with that host contract. |

Editions 1–2 describe earlier preview contracts. Use the [exact compatibility matrix](../specs/compiler-artifact.md#source-and-artifact-identity), not an edition number alone. Archive names and manifest statuses can retain preparation-time `candidate` or `release` wording; neither determines public publication. Frozen guides and archive bytes stay unchanged.

<a id="qualified-candidate-edition-9"></a>
The published edition-9 packet retains its qualified bytes and hashes. Its frozen guide retains preparation-time status; use this catalog and the exact [provenance record](../releases/source-provenance.md#authoring-companion-reproduction) for current selection.

## Verify before loading

Obtain the archive's SHA-256 independently from its trusted release or qualified packet record, then verify before extracting/loading it:

```sh
python scripts/authoring-companion.py verify "$ARCHIVE" --version "$EDITION" --sha256 "$PIN"
```

Verification checks the trusted digest, exact inventory, manifest and payload hashes. Match the manifest's contracts and producer to the host, then load only the named guide. Supply the model and tools separately; a packet grants no execution authority.

<a id="stage-the-edition-2-preparation-packet"></a>
## Stage the edition-3 preparation packet

The `keir-authoring-preparation/1` packet has its own edition numbers. Core's [authoring SDK](../../authoring-sdk/README.md) includes edition 3. For a host that stages the packet separately, run this from Core with `REVISION` set to the commit your host pins:

```sh
git -c core.autocrlf=false archive --format=zip --output=keir-preparation-v3.zip "$REVISION" -- \
  docs/agents/keir-authoring-skill-v3.json docs/agents/keir-authoring-skill-v3.md \
  docs/specs/language.md authoring/prepare-candidate-v3.mjs authoring/host-semantics.mjs \
  authoring/review.mjs
```

Extract the archive without changing the paths or line endings. Point the host at the extracted root. Daymark uses the packaged packet by default. When `KEIR_PREPARATION_PACKET` is set, it verifies that directory against the same manifest pin before enabling Send. The explicit Git setting preserves the pinned language reference bytes on Windows.

The packet contains:

| File | Purpose |
| --- | --- |
| [keir-authoring-skill-v3.md](keir-authoring-skill-v3.md) | The instructions for the assistant. They are the same for every host. |
| [keir-authoring-skill-v3.json](keir-authoring-skill-v3.json) | The manifest: the size and digest of each file, and the supported versions. |
| [language.md](../specs/language.md) | The language reference that the assistant receives with the instructions. |
| [prepare-candidate-v3.mjs](../../authoring/prepare-candidate-v3.mjs) | Builds and reads the `prepare_candidate` tool. |
| [host-semantics.mjs](../../authoring/host-semantics.mjs) | Checks the host's semantics document. |
| [review.mjs](../../authoring/review.mjs) | [Describes each program](../specs/host-semantics.md#describe-a-program) for the person, and [checks what its examples show](../specs/host-semantics.md#check-what-the-examples-show). |

Edition 3 replaces the single text argument of `prepare_candidate` with typed fields built from the host's case declarations. Build the tool with `prepareCandidateTool(isolation, entries, { snapshot, base })` and decode a call with `readCandidate(args, isolation)`. Pass only the entries that `readHostSemantics` returns, so a program can name only a published model and entrypoint. Give the assistant the filtered [semantics document](../specs/host-semantics.md) as `semantics`. Supplying `snapshot` and `base` saves the assistant from copying those identifiers.

Allow at most two provider calls per Send. For the second, use `correctsOnly(path, before, after)` to limit a repair to the diagnosed error or to append missing examples. A difference between expected and observed results never authorizes a general rewrite. When all failures are known differences in unchanged examples from the saved version, `replacesOnly(ids, before, after)` allows replacing just those examples in place. Show the person every changed or removed example before confirmation.

The `isolation` declaration describes how the host runs a proposal's examples:

| Field | Content |
| --- | --- |
| `initial` | A schema for the facts an example starts with. |
| `operations` | For each action: its `id`, its `input` schema and the `observation` schema for what can be seen afterwards. |
| `facts` | Plain statements about how these examples run, such as that a valid write always succeeds there. Facts about real use belong in the semantics document. |

Use closed object schemas, so the assistant gets a typed field for each value. If an observation is either absent or complete, such as the details of a task that may not have been created, declare it as `anyOf` with an empty closed object and the full object. The assistant then can't leave out one field. A schema the tool can't express becomes a JSON text field.

[Edition 2](keir-authoring-skill-v2.md) stays unchanged for hosts that pin it: use the same command with `keir-authoring-skill-v2.json`, `keir-authoring-skill-v2.md` and `prepare-candidate.mjs`, and leave out `host-semantics.mjs` and `review.mjs`. [Edition 1](keir-authoring-skill-v1.md) only handled discussion.

<a id="build-and-verify-the-effect4-authoring-companion"></a>
<a id="build-and-verify-the-authoring-companion"></a>
<a id="build-from-committed-inputs"></a>
<a id="record-release-assets"></a>
<a id="reproduce-historical-edition-4"></a>
[Reproduction inputs, pins and optional package checks](../releases/source-provenance.md#authoring-companion-reproduction) belong to the provenance record. [Daymark's package record](https://github.com/rore/keir-demo-app/blob/main/docs/package-provenance.md) identifies its adopted packet and packages.
