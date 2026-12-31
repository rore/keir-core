# Embed Keir authoring in a Node.js app

`@keir/authoring` adds the authoring side of Keir to a Node.js application. A person describes the behavior they want. An AI assistant proposes a Keir extension for it. The SDK compiles the proposal, describes what it really does and runs its examples. The person then decides whether to approve it and turn it on.

You supply the parts that only your application knows: what extensions may use, how to run an example safely, which AI provider to call and who is allowed to change things.

This guide is for developers. If Keir is new to you, read [Inside Keir](https://github.com/rore/keir-core/blob/main/docs/inside-keir.md) first.

## Run the example

The [example](https://github.com/rore/keir-core/tree/main/examples/authoring) is a small booking app. An administrator describes what should happen to bookings with guests, and the app then does it.

You need Node.js 24.14.1 or later and Java 21. From a copy of the Keir repository:

```sh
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
| `approve` | Records that this person approved this exact version with these results. It works only if the examples passed and ran every extension in the draft |
| `activate` | Puts the approved draft in use |
| `disable` | Turns off the extension in use |

Only `send` contacts the AI provider, at most twice per message. The assistant can only propose. It has no way to save, approve or turn on anything.

An explanation or clarification leaves a confirmable proposal in place while its session, saved draft, live selection and exact review inputs still match. Changing any of those can require a new proposal. The selection status tells you separately whether a verified rule is in use, off, not set up, or blocked.

### Upgrade an existing store

Back up the store and keep the previous package before testing an upgrade on a copy. A 0.1.1 selection keeps running while its original host, catalog, isolation and semantics still match exactly. If they changed, prepare and approve a fresh revision. The upgrade does not rewrite old approvals. New approvals can keep running when the host explicitly declares compatible semantics and the other execution inputs still match. New decisions always use the exact reviewed inputs.

To roll back, use the previous package with the pre-upgrade backup. An older package cannot verify approvals created by the new package. Keep the upgraded store separately if it contains work you need.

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

For a fixed catalog, pass model bytes and declarations directly:

```js
const studio = createAuthoring({
  host: { id: 'example.bookings', models: [bookingDcmBytes], semantics, isolation, observeCase },
  provider, store,
});
```

Pass UTF-8 JSON DCM `/4` or configured `/5` bytes for the complete catalog this store is authorized to use. The SDK validates the models, derives discovery and resolution from their canonical bytes, and checks that isolation accepts object-shaped setup, arguments and nonempty observations. Invalid setup reports a declaration path before the provider runs. The assistant offers only described hooks that an isolation action can exercise. It can still discuss the catalog when no hook can be checked. Supply new setup to a new SDK instance when declarations change, and keep `session.authorize()` on every request.

Distinct versions of the same domain can share a hook. Each program names an exact model digest and hook, and each mini-app still has at most one program per hook. List each offered version in the semantics document. Adding or withdrawing a model changes the catalog snapshot and makes decisions and selections checked against the old catalog stale. Their saved history remains readable.

Use `explainOnly: true` on Send for inspection without preparation. With a pending proposal, ordinary Send can discuss it but cannot replace it. To revise it, send `edit: { kind: 'proposal', id: state.proposal.id }`. To revise the exact Live or Draft revision, use `kind: 'live'` or `'draft'` with its `revisionId`. Include `replaceOfferId: state.proposal.id` for a Live or Draft edit only when a proposal is pending. Confirm remains a separate authorized command. Component hosts pass the same Send options and their trusted `pendingOfferId` into the shared turn. Resolve the edit in the host's authorized scope and include the selected source, cases, view and resolved settings in the required provider context.

For a wording-only edit, the caller can add `wording: { hook, returnField, expectedField }` inside `edit`. Choose one existing direct string return literal and its matching top-level string fact on the saved examples. Each affected example action must invoke only that hook. Both SDK paths reject unsupported selections before contacting the provider. Only the selected return and its matching facts can change, to the same new constant text. A diagnosed expression error at that slot can be corrected once. The change still needs independent examples and a separate confirmation. Component hosts pass the turn's tool controls unchanged to `miniAppAuthoringHandler` and supply the exact catalog and isolation in discovery.

An edit without `wording` is a free-form proposal. Its examples check the proposed behavior, and its review shows changes to the saved expectations. Passing examples do not establish that the proposal made only the changes intended by the person.

For a linked outcome, the isolated observer returns invocation records in execution order, including the order of hooks within one native action. When an action can invoke both ends, the same action must witness both ends. The SDK does not use a hook from a different invocation of that action to complete the pair.

When `miniAppAuthoringHandler` refuses a specific declared link, its immediate caller can read the non-enumerable `error.linkClaims`. It identifies the zero-based dependency and link positions (`outcome` and `index`) and the scoped `failed` and `siblings` references. These are proposal claims, not proof. Unknown declarations and aggregate witness failures have no such detail. The turn does not send or persist it.

For a configured evaluation, edition 9 skips an altered copy only when it replaces a direct, typed membership test with its proven value for the actual empty settings list. It still checks the original evaluation and other altered copies using the selected settings. Each invocation must report the `configDigest` it executed. Edition 8 stays readable under its original pin.

For top-level `const` or `enum`, at least one allowed value must pass the full schema as an object. An observation must also contain at least one fact. Preflight does not determine whether arbitrary schema combinations admit a usable value. The SDK still validates each example against the full schema.

If your catalog changes per request, or your store already contains revisions pinned to a dynamic catalog snapshot, keep the existing callback form:

| You write | What it tells the SDK |
| --- | --- |
| `id` | A fixed name for this set of extensions |
| `discover()` | The [models](https://github.com/rore/keir-core/blob/main/docs/specs/domain-model.md) that extensions may use, and a `snapshot` name. Change the name when the models change |
| `semantics()` | What your events and operations [mean](https://github.com/rore/keir-core/blob/main/docs/specs/host-semantics.md). The assistant relies on it, and the description that people approve is built from its words |
| `resolveDefinition()` | The exact bytes of a model, and the versions it belongs to |
| `isolation()` | What an example can set up, which actions it can try and what can be seen afterwards |
| `observeCase()` | Runs one example on made-up data and returns what happened |

Two more are optional. `validatePlan()` rejects a proposal that your application can't support. `validateTrace()` checks that the reported results and the extensions that ran agree.

`observeCase()` has three rules:

- **Use the real extension with simulated services.** Never touch real data.
- **Report what you saw.** It isn't given the expected result, so don't try to guess it.
- **Report every extension that ran**, in order. A draft can be approved only if its examples ran each of its extensions.

If a write runs another extension inside the same isolated action, opt in with `nestedInvocation: { version: 1, from, capability, to }` on that action's operation. Use the source entrypoint, write capability and nested entrypoint from the host catalog. After the source invocation, report at most one nested row for that action, with its normal `step` and `entrypoint` and `nested: { from, writeStep }`. `writeStep` is the executed call's compiled step ID. Observe the nested call itself. An ordinary invocation of the same extension cannot prove this link. Keep the original isolation and evidence with earlier revisions.

One host can offer several moments, such as "after a loan is added" and "before it's completed". The assistant can then propose several extensions that work together as a [mini-app](https://github.com/rore/keir-core/blob/main/docs/mini-apps.md).

For a [read-only evaluation](../docs/specs/host-model-binding.md#read-only-evaluation), describe the input and all returned fields and offer an isolated operation that invokes only that entrypoint. An example must compare the complete result and identify the invocation. Report the actual checked runtime values, including unexpected values, without giving the observer the expected result. Keep authorization, collection traversal and real data in the host.

New evaluations use the edition-6 checker. `createAuthoring()` selects it automatically. When using the separate components, read `readPackagedPreparationPacket({ current: true, evaluation: true })` and call `loadPreparationPacket(bytes, { current: true })`. For fresh authoring without evaluations, omit `evaluation`. Keep the `source.preparation` returned for the actual candidate with its revision. Existing edition-4 evidence keeps its original pin. An optional `source.view` contains the entrypoint, its String section field and ordered `{id, label}` sections. Keep that view with the exact checked source. Validate any host-specific meaning before review and again before rendering the result.

With a configured `keir-dcm/5` model, use the edition-5 packet (`{ settings: true }`) and keep the complete resolved `source.params` with the revision. On first authoring, the SDK materializes the program's declared defaults. When checking a saved configuration, `observeCase()` receives those exact values. Pass them to `prepareMiniApp()` and record each invocation's `configDigest` from its actual runtime outcome. The observation is rejected if the digest is absent or belongs to another configuration, even when the returned facts match. A settings-only edit preserves the artifact bundle digest and needs its own approval and evidence.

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

For private drafts or several discussions, use the SDK's separate parts instead of `createAuthoring`. [Daymark does this](https://github.com/rore/keir-demo-app/blob/main/docs/read-extension-lifecycle.md#authoring-sdk), with its own flow and storage.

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

Return `true` or nothing to allow access. Return `false`, throw, or reject to deny it. Session guards may be async. The SDK checks access again before it saves or returns state. If access is lost after a save, the reply is withheld and the original receipt remains available for an authorized retry.

The separate `readAuthoringCatalog` and `resolvePublishedDefinition` helpers use synchronous scope guards. Return `true` or nothing to allow access; `false`, a throw, or a promise stops the call.

## Show it in the browser

`Studio` is an optional React component with the conversation, the proposal, its examples and the decision buttons. It needs React 18 or later and comes without styles.

```jsx
import { Studio } from '@keir/authoring/studio';

<Studio state={state} pending={busy} error={error} act={send} />
```

`act(action, text, options)` is your function. For Send, forward the options unchanged, so Explain only and Edit this version apply to the requested turn.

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

## Compatibility

| | Authoring SDK 0.1.2 |
| --- | --- |
| Runtime | `@keir/runtime-node` 0.5.2 |
| Formats | Source `keir/3`, model `keir-dcm/4`, mini-app `keir-mini-app/1` |
| Included | The compiler (`keir-compiler-java/0.5.0`) and the assistant's instructions (preparation packet, edition 3) |

The SDK is experimental, so its API can change between versions.

Back up the complete store before upgrading from 0.1.1. Existing approvals remain usable only while their original fingerprint still matches. They are not rewritten. After upgrades, new approvals bind both the exact review and a separate execution identity. If you need to roll back, restore the matching 0.1.1 store backup with the old package; do not rely on 0.1.1 to run a new approval.

## Evaluate a bounded collection

Pass `evaluateReviewCollection` an authorized snapshot of structured-cloneable data records, the reviewed projection and a deadline. Records, projection and observations must not contain shared memory. The SDK checks the raw record count and captures the inputs before awaiting access, then evaluates each distinct record once. Supply a clock with nonnegative, nondecreasing safe-integer readings. If the clock throws or returns an invalid reading, the collection fails. `authorize` and `assertCurrent` may be async: explicit `false`, a throw or a rejection prevents disclosure. At or after the deadline, any returned result has `definitive: false`, even if the scan already finished.

## Preview an isolated effect

Use `previewEffects` from `@keir/authoring/effect-preview` with one authorized snapshot, its exact total or declared sample total, and a bounded deadline. Supply a simulation callback that invokes the same checked artifact and compares native-equivalent before and after facts on the copy. Keep runtime effect evidence separate. Use `CHANGE`, `UNCHANGED`, `EXCLUDED`, `INVALID`, `FAILED`, or `UNPROCESSED`; changed rows also carry the exact operation and before/after facts.

The SDK deduplicates targets, checks authority while traversing, and requires a current snapshot before returning. Expiry and cancellation leave unprocessed targets visible. `confirmable` means an exact manual preview is complete and has changes. It is not a write grant. The host still owns the immutable plan, confirmation, target versions and real dispatch authority. A hypothetical import or sample cannot authorize a run.
