# Embed Keir authoring in a Node.js app

`@keir/authoring` adds the authoring side of Keir to a Node.js application. A person describes the behavior they want. An AI assistant proposes a Keir extension for it. The SDK compiles the proposal, describes what it really does and runs its examples. The person then decides whether to approve it and turn it on.

You supply the parts that only your application knows: what extensions may use, how to run an example safely, which AI provider to call and who is allowed to change things.

This guide is for developers. If Keir is new to you, read [Inside Keir](https://github.com/rore/keir-core/blob/main/docs/inside-keir.md) first.

**What's released.** Authoring SDK 0.1.2 with `@keir/runtime-node` 0.5.2. This guide describes the next release, which uses a newer format, so read the [guide for 0.1.2](https://github.com/rore/keir-core/blob/11a68a1bfe9ea551d6467ad32abda936d49013f5/authoring-sdk/README.md) to use the released packages. Sections marked *not released yet* are new since then. The SDK is experimental, so its API can change between versions.

## Run the example

The [example](https://github.com/rore/keir-core/tree/main/examples/authoring) is a small booking app. An administrator describes what should happen to bookings with guests, and the app then does it.

You need Node.js 24.14.1 or later and Java 21. Get a copy of the released version and run it:

```sh
git clone https://github.com/rore/keir-core.git
cd keir-core
git checkout 11a68a1  # the last version for these packages
cd examples/authoring
RELEASES=https://github.com/rore/keir-core/releases/download
curl -fLO "$RELEASES/v0.5.2/keir-runtime-node-0.5.2.tgz" &&
curl -fLO "$RELEASES/authoring-sdk-v0.1.2/keir-authoring-0.1.2.tgz" &&
curl -fsSL "$RELEASES/v0.5.2/SHA256SUMS" | sha256sum --check --ignore-missing &&
curl -fsSL "$RELEASES/authoring-sdk-v0.1.2/SHA256SUMS" | sha256sum --check &&
npm install &&
node run.mjs
```

It stops if a checksum doesn't match. If your Mac has no `sha256sum`, use `shasum -a 256` with the same options.

<details>
<summary>Windows PowerShell</summary>

```powershell
$ErrorActionPreference = 'Stop'
git clone https://github.com/rore/keir-core.git
cd keir-core
git checkout 11a68a1  # the last version for these packages
cd examples/authoring
$releases = 'https://github.com/rore/keir-core/releases/download'
$packages = @{ 'v0.5.2' = 'keir-runtime-node-0.5.2.tgz'; 'authoring-sdk-v0.1.2' = 'keir-authoring-0.1.2.tgz' }
foreach ($release in $packages.Keys) {
  $file = $packages[$release]
  Invoke-WebRequest -UseBasicParsing "$releases/$release/$file" -OutFile $file
  Invoke-WebRequest -UseBasicParsing "$releases/$release/SHA256SUMS" -OutFile "SHA256SUMS-$release"
  $hash = (Get-FileHash $file -Algorithm SHA256).Hash.ToLowerInvariant()
  if (-not (Select-String -Path "SHA256SUMS-$release" -SimpleMatch "$hash  $file" -Quiet)) { throw "Checksum mismatch: $file" }
}
npm install
node run.mjs
```

</details>

Node.js may print a warning that SQLite is experimental.

The example shows the proposal and asks you three questions: save and check it, approve it, turn it on. Answer `y` to each. It ends with:

```text
Sam books the library with 2 guests: refused. Choose a room that allows guests.
Sam books the hall with 2 guests: saved
```

This run is always offline. A saved reply stands in for the AI provider. Everything else is real: the compiler, the checks, the approval and the runtime.

To ask a real assistant for an extension of your own, set these variables and pass your request. **The provider may charge you.**

| Variable | OpenAI | Anthropic |
| --- | --- | --- |
| `KEIR_AI_PROVIDER` | `openai` | `anthropic` |
| `KEIR_AI_MODEL` | `gpt-5.6-terra` | `claude-haiku-5-5` |
| The key | `OPENAI_API_KEY` | `ANTHROPIC_API_KEY` |

```sh
node run.mjs "Refuse a booking with more guests than seats"
```

## What happens at each step

| Command | What the SDK does |
| --- | --- |
| `send` | Sends the message, the recent conversation and what your application offers to the AI provider. The assistant answers, asks a question or makes a proposal. The SDK shows a proposal only if it compiles, can be described completely and passes its own examples |
| `confirm` | Saves the proposal as a draft, then runs its examples again |
| `check` | Runs the draft's examples again. This removes the draft's approval. The rule in use keeps its own approval and evidence |
| `revise-settings` | Saves and checks a new settings draft through the headless SDK. The executable bundle and rule in use stay the same |
| `approve` | Records that this person approved this exact version with these results. It works only if the examples passed and ran every extension in the draft |
| `activate` | Puts the approved draft in use |
| `disable` | Turns off the extension in use |

Only `send` contacts the AI provider, at most twice per message. The assistant can only propose. It has no way to save, approve or turn on anything.

Asking a question about a proposal doesn't remove it. You can still confirm it, unless the saved draft, the extension in use or your application's setup changed in the meantime.

### Change a proposal or a saved version

*Not released yet.* These options on `send` say exactly what the message is about:

| Option | Effect |
| --- | --- |
| `explainOnly: true` | The assistant only answers. It can't make a proposal |
| `edit: { kind: 'proposal', id }` | Revises the pending proposal, `state.proposal.id`. Without it, the assistant can discuss that proposal but not replace it |
| `edit: { kind: 'draft', id }` | Starts from the saved draft, `state.draft.revisionId`. Use `kind: 'live'` with `state.selection.revisionId` for the version in use. If a proposal is pending, also pass its ID as `replaceOfferId` |
| `edit: { …, wording: { hook, returnField, expectedField } }` | Changes only one fixed text that an extension returns, and the same text in its examples. The SDK rejects any other change |

Without `wording`, an edit can change anything. Its examples check the new behavior, and the review shows which expected results changed. Passing examples don't prove that nothing else changed.

`state.proposal.comparison`, when available, identifies the version used for comparison. It contains the kind (`live`, `draft` or `proposal`), its exact ID and the earlier rule descriptions, resolved settings and collection presentation. An older proposal may have no comparison. Studio shows the comparison source and identifies the Live revision separately.

## Connect your application

```js
import { DatabaseSync } from 'node:sqlite';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { readAuthoringConfig } from '@keir/authoring/authoring-config';
import { createAuthoringProvider } from '@keir/authoring/authoring-provider';
import { host } from './host.mjs';

const studio = createAuthoring({
  host,
  provider: createAuthoringProvider(readAuthoringConfig()),
  store: sqliteStore(new DatabaseSync('authoring.sqlite')),
});
```

### 1. The host: what your application offers

This is most of the work. Start from the example's [host.mjs](https://github.com/rore/keir-core/blob/main/examples/authoring/host.mjs) and replace the booking parts.

| You write | What it tells the SDK |
| --- | --- |
| `id` | A fixed name for this set of extensions |
| `discover()` | The [models](https://github.com/rore/keir-core/blob/main/docs/specs/domain-model.md) that extensions may use, and a `snapshot` name. Change the name when the models change |
| `semantics()` | What your events and operations [mean](https://github.com/rore/keir-core/blob/main/docs/specs/host-semantics.md). The assistant relies on it, and the description that people approve is built from its words |
| `resolveDefinition()` | The exact bytes of a model, and the versions it belongs to |
| `isolation()` | What an example can set up, which actions it can try and what can be seen afterwards |
| `observeCase()` | Runs one example on made-up data and returns what happened |

Two more are optional. `validatePlan()` rejects a proposal that your application can't support. `validateTrace()` checks that the reported results and the extensions that ran agree.

**If your models never change while the application runs**, there's less to write (*not released yet*). Pass their bytes instead of `discover()` and `resolveDefinition()`, and pass `semantics` and `isolation` as plain objects:

```js
host: { id: 'example.bookings', models: [bookingModelBytes], semantics, isolation, observeCase }
```

The SDK checks this setup when it starts. The assistant is offered only moments that you described and that an example can try.

`observeCase()` has three rules:

- **Use the real extension with simulated services.** Never touch real data.
- **Report what you saw.** It isn't given the expected result, so don't try to guess it.
- **Report every extension that ran**, in order. A draft can be approved only if its examples ran each of its extensions.

One host can offer several moments, such as "after a loan is added" and "before it's completed". The assistant can then propose several extensions that work together as a [mini-app](https://github.com/rore/keir-core/blob/main/docs/mini-apps.md).

**If one extension's write makes another one run** in the same action (*not released yet*), declare `nestedInvocation: { version: 1, from, capability, to }` on that action in `isolation()`. Then report the second run with `nested: { from, writeStep }`, where `writeStep` is the step that made the write. Report it only if you saw that call happen.

#### Settings

*Not released yet.* With a [model that has settings](https://github.com/rore/keir-core/blob/main/docs/specs/configured-settings.md), a proposal also contains their values.

- `observeCase()` receives the exact values as `params`. Pass them to `prepareMiniApp()`.
- Report each run with the `configDigest` that the runtime returned. The SDK rejects a result that ran with other values.
- Changing only the values keeps the compiled extension. It still needs its own check and approval.

#### Read-only evaluations

*Not released yet.* An [evaluation](https://github.com/rore/keir-core/blob/main/docs/specs/host-model-binding.md#read-only-evaluation) works out a result for one record, such as whether a view shows it. Describe its input and every returned field, and offer an action that runs only that evaluation. An example compares the complete result.

A proposal for a view can include `source.view`: the moment, the field that names the section, and the sections with their labels. Keep it together with the checked extension. [Show a saved view](#show-a-saved-view) runs it on real records.

### 2. The provider: which AI to call

`createAuthoringProvider` supports the two models in the table above. To use another model, write an object with a `complete(request)` method. It returns text or one tool call, and the number of tokens used. See the [types](https://github.com/rore/keir-core/blob/main/authoring-sdk/index.d.ts).

The SDK doesn't limit spending. To refuse a request, pass `beforeDispatch` to `createAuthoring`. It runs before each AI request, and the request isn't sent if it returns `false`. It can only refuse. It doesn't keep accounts for you.

For a hard spending limit, use your own store:

1. When it saves the checkpoint for an AI request, reserve the highest possible cost in the same transaction. That checkpoint has the phase `DISPATCH` and the kind `provider`.
2. When it saves the matching `RESULT`, replace the reservation with the usage it reports.
3. If the usage is unknown, or no result arrives, keep the reservation. The provider may still charge you.

### 3. The store: where the work is saved

`sqliteStore` keeps the conversation, the draft and the extension in use. Use a separate database, with its own connection, for each independent set of extensions. Everyone with access to it shares one conversation and one active version, so it suits a small group of administrators.

If you need something else, such as shared storage for several servers, write your own store. It must:

- save each version as a complete snapshot, together with its operation ID and request, and keep them
- refuse a save if the version isn't exactly one higher than the last
- refuse an operation ID that was used for a different request
- call the `verify` function that `append` receives, and save only if it succeeds, all in one transaction.

### 4. The session: who is asking

Your server creates this for each request. Never take it from the browser.

```js
const session = {
  actor: user.id,          // letters, digits, _ and - only, so not an email address
  sessionId: login.id,     // the same
  signal: request.signal,  // optional: stops the work if the person cancels
  async authorize() { if (!await mayManageExtensions(user)) throw new Error('Not allowed'); },
};

let state = await studio.read(session);
state = await studio.command(session, {
  action: 'send', text: 'Refuse a booking with more guests than seats',
  version: state.version, operationId: crypto.randomUUID(),
});
```

Throw to refuse access. The SDK checks access again before it saves or returns anything. If someone loses access after a save, they don't get the reply, but the save stays.

## Show it in the browser

`Studio` is an optional React component with the conversation, the proposal, its examples and the decision buttons. It needs React 18 or later and comes without styles.

```jsx
import { Studio } from '@keir/authoring/studio';

<Studio state={state} pending={busy} error={error} act={send} />
```

`act(action, text, options)` is your function. Pass the options of a `send` on unchanged:

```tsx
async function send(action, text, options) {
  const request = { action, text, version: state.version, operationId: crypto.randomUUID(),
    ...(action === 'send' ? options : {}) };
  const updated = await sendCommand(request);
  if (!updated) return false;
  setState(updated);
  return true;
}
```

You can also build your own screens from `state`. Show `source.review`, which the SDK writes from the extension itself. The assistant's message is only a summary and can be wrong. Use `selection.status` for what is running and `draft.current` to know whether the draft still matches its review inputs. Checking a draft again does not change the selection.

## Use the extension that is turned on

Before the operation that you protect, ask for the version in use:

```js
const selected = await studio.selected();
```

| Result | What to do |
| --- | --- |
| `null` | Someone turned extensions off. Continue as usual |
| A manifest and artifacts | Run them with `@keir/runtime-node`, as `mayBook` does in the example |
| It throws | Stop. Something is wrong with the saved version, or nobody has chosen yet |

A new store has no choice yet, so `selected()` throws. When you set up a store that you know is new, an administrator can send `disable` once to start with extensions turned off. Never do this automatically, at startup or because `selected()` failed. That would turn off a check that people rely on.

`ALLOW` lets your application continue with its own checks. It doesn't replace them. [Decisions before an operation](https://github.com/rore/keir-core/blob/main/docs/embedding.md#before-a-native-operation) has the details.

## When something goes wrong

Errors have a `code`:

| Code | Meaning |
| --- | --- |
| `STALE_CONTEXT` | Something changed since the page was loaded, or the request isn't valid in this state. Read the state again. It's also the answer to an `actor`, `sessionId` or `operationId` with other characters |
| `DISPATCH_DENIED` | Your `beforeDispatch` said no |
| `AI_BUSY`, `PROVIDER_…` | The AI provider wasn't reached, refused, or gave an unusable answer |
| `SHARED_OFFER_INVALID`, `INVALID_TOOL_ARGUMENTS` | The assistant's proposal didn't pass, and couldn't be corrected. Nothing was offered |
| `TOOL_FAILED` | The proposal couldn't be checked. First make sure that Java 21 works: set `JAVA_HOME`, or put `java` on the path |

**If a reply is lost**, read the state first. It shows what was saved.

You can also send the same command again, from the same person and session, with exactly the same input, including `operationId` and `version`. If the SDK saved a checkpoint for it, it returns the current state and a `replay` receipt. `COMPLETE` confirms the command finished. `SAVED_UNCHECKED` identifies the exact revision saved by Confirm. `INTERRUPTED` means the operation did not record completion. None of these receipts repeat provider or compiler work. If there is no checkpoint, the command runs only if its expected version is still current.

If `confirm` was interrupted after it saved the draft, use `check` to finish. Offer `approve` only when `draft.evidence.eligible` is true.

For `revise-settings`, pass the current command `version`, an `operationId`, the exact `source: { kind: 'live' | 'draft', id }`, and the complete typed `params`. Supply `expectations` for every source case in order: `{ caseId, expected }`, plus `collectionExpected` for a collection. Each expected row supplies the original `step` and independently chosen `facts`. The SDK keeps case inputs, program defaults, and executable bytes and checks the new configuration. A pending offer or stale source blocks the command. If interrupted after saving, replay the exact request to read its status and use `check` on the unchecked draft. Approval and activation remain separate.

## Show a saved view

*Not released yet.* An evaluation answers for one record. `evaluateReviewCollection` from `@keir/authoring/review-collection` runs it for many, then groups, sorts and limits them:

```js
const view = await evaluateReviewCollection({
  snapshot: { records, complete: true },   // only records that this person may see
  maxRecords: 500,
  sections: [{ id: 'matches', label: 'Matches' }],
  collection: { groupBy: 'project', order: [{ field: 'plannedDay', direction: 'asc', missing: 'last' }], limit: 20 },
  declarations: { collation: 'utf16-code-unit', groups: ['project'], sort: { plannedDay: 'text' }, maxPerGroup: 20 },
  authorize, assertCurrent, deadline, signal,
  async evaluate(record, deadline) { /* run the extension on this record */ },
});
```

- **You decide what's possible** in `declarations`: the fields people can group and sort by, and the largest group. `collection` is the choice that was reviewed.
- **`authorize`** checks that the person may still see these records, and **`assertCurrent`** that the records and the extension haven't changed. Return `false` or throw to stop.
- **`deadline`** is `{ clock: { nowMs }, expiresAtMs }`. Records that it doesn't reach count as `unprocessed`.
- **`evaluate`** returns `{ state: 'HIDDEN' }`, or `{ state: 'SHOWN', sectionId, reason, group, keys }`. Return `{ state: 'FAILED' }` if the extension didn't complete.
- **Check `definitive` before you show a count.** It's `false` if a record failed, the snapshot was incomplete or time ran out.
- **To sort by a value that the extension works out**, name the sort key and the returned Integer field in `declarations.outputFields`. Then `evaluate` also returns the extension's checked result as `output`, and leaves that key out of `keys`. Otherwise the record counts as failed. [Rank by a match](https://github.com/rore/keir-core/blob/main/docs/specs/review-text.md#rank-by-a-match) has the exact rules. This needs a [`keir-dcm/6`](https://github.com/rore/keir-core/blob/main/docs/specs/compiler-artifact.md#source-and-artifact-identity) model.
- **To let the assistant propose grouped views**, add `collection: { entrypoint, fields, operation, visibleField, reasonField }` to `isolation()`. `fields` holds the same declarations. Its examples then also check the groups and what's below the limit.

`compareReviewCollections(live, draft)` from `@keir/authoring/review-comparison` says which records a new version would add, remove or move. Give it two results from the same snapshot.

The [planned tasks test](https://github.com/rore/keir-core/blob/main/examples/authoring/planned-tasks-collection.test.mjs) is a complete example.

## Preview changes and apply them

*Not released yet.* Suppose an extension adds a tag to each selected record that matches. Someone should see the exact changes first, then run exactly those. Two functions help:

| | What it does |
| --- | --- |
| `previewEffects` from `@keir/authoring/effect-preview` | Simulates the extension on each record and reports what would change. It never writes |
| `runReviewedEffects` from `@keir/authoring/reviewed-effects` | Works through the confirmed changes one at a time, and never retries one |

**Preview.** Pass these, with the same `authorize`, `assertCurrent` and `deadline` as for a [saved view](#show-a-saved-view):

| Input | Content |
| --- | --- |
| `snapshot` | `{ records, total, complete, sampled }`. `total` is how many records the full set has. Set `sampled` to `true` if you left some out on purpose |
| `kind` | `'MANUAL'` for records that exist. `'HYPOTHETICAL_IMPORT'` for made-up ones, which can never be confirmed |
| `maxRecords` | At most 1,000 |
| `simulate(record)` | Runs the extension on a copy. Returns a `state`, and the values `before` and `after`. For a change, it also returns the exact `operation` |

Each record ends in one of these states:

| State | Meaning |
| --- | --- |
| `CHANGE` | The record would change. `before` and `after` must differ, and without an `operation` the record counts as `FAILED` |
| `UNCHANGED` | It already has the result |
| `EXCLUDED` | The extension doesn't apply to it |
| `INVALID` | Your application would reject the change |
| `FAILED` | The simulation didn't complete |
| `UNPROCESSED` | Time ran out or the person cancelled first. The SDK sets this one |

Offer to apply the changes only if `confirmable` is `true`. It's `false` for a sample, made-up records, an incomplete preview, one with a problem, or one with nothing to change.

**Run.** Save the confirmed plan first: the exact extension, the records with their versions, and the changes. Pass `maxTargets` (at most 1,000), a `deadline`, an `authorize` function that is checked before each change, and three more functions:

1. `claim()` picks the next change and saves its operation key before anything is written. Return `null` when none are left.
2. `dispatch(intent)` makes the change. In one transaction, check the claim, the permissions and the record's version, then save the change and its receipt.
3. `settle(intent, outcome)` records the result. Return `'SETTLED'` only when it's certain. Any other answer stops the run with the status `UNRESOLVED`.

**Your application prevents duplicates, not the SDK.** The SDK never retries a change within a run. After a restart, only your saved claims and receipts show what was already tried. If the run stops, look for the saved receipt before you continue. The SDK doesn't store the plan or grant permission to write. If your application can't make these guarantees, offer only the preview.

The [reading list test](https://github.com/rore/keir-core/blob/main/examples/authoring/paper-review.test.mjs) is a complete example, including a lost reply.

## Build your own flow from the parts

`createAuthoring` fits one shared conversation. For private drafts or several discussions, use the separate modules that it's made of, as [Daymark does](https://github.com/rore/keir-demo-app/blob/main/docs/read-extension-lifecycle.md#authoring-sdk).

| Module | Use it to |
| --- | --- |
| `/keir-authoring-agent` | Run one conversation turn |
| `/preparation-packet` | Load the [assistant's instructions](https://github.com/rore/keir-core/blob/main/docs/agents/assistant-instructions.md) |
| `/mini-app-authoring`, `/mini-app-preparation` | Turn the assistant's proposal into a compiled, described set of extensions |
| `/verification` | Run examples and check the evidence |
| `/compiler` | Compile |
| `/studio/rules`, `/studio/rule-changes` | Show a rule, or what changed in it |

- Save the `source.preparation` that comes back with a proposal. It says which instructions and checks the proposal was made with.
- `readAuthoringCatalog` and `resolvePublishedDefinition` need a synchronous permission check. A promise stops the call.
- If the assistant claims a link between two extensions that your application doesn't support, `error.linkClaims` says which one. It's what the assistant claimed, not evidence.
