# Embed Keir authoring in a Node.js app

`@keir/authoring` adds the authoring side of Keir to a Node.js application. A person describes the behavior they want. An AI assistant proposes a Keir extension for it. The SDK compiles the proposal, describes what it really does and runs its examples. The person then decides whether to approve it and turn it on.

You supply the parts that only your application knows: what extensions may use, how to run an example safely, which AI provider to call and who is allowed to change things.

This guide is for developers. If Keir is new to you, read [Inside Keir](https://github.com/rore/keir-core/blob/main/docs/inside-keir.md) first.

## Run the example

The [example](https://github.com/rore/keir-core/tree/main/examples/authoring) is a small booking app. An administrator describes what should happen to bookings with guests, and the app then does it.

You need Node.js 24.14.1 or later and Java 21. From a copy of the Keir repository:

```sh
cd examples/authoring
curl -fLO https://github.com/rore/keir-core/releases/download/v0.5.2/keir-runtime-node-0.5.2.tgz
curl -fLO https://github.com/rore/keir-core/releases/download/authoring-sdk-v0.1.1/keir-authoring-0.1.1.tgz
npm install
node run.mjs
```

In PowerShell, type `curl.exe` instead of `curl`. Node.js may print a warning that SQLite is experimental. In your own application, [check the downloads](https://github.com/rore/keir-core/blob/main/docs/installation.md#install-the-authoring-sdk) too.

The example shows the proposal and asks you three questions: save and check it, approve it, turn it on. Answer `y` to each. It ends with:

```text
Sam books the library with 2 guests: refused. Choose a room that allows guests.
Sam books the hall with 2 guests: saved
```

Without an AI provider, the example uses a saved reply. Everything else is real: the compiler, the checks, the approval and the runtime. To ask a real assistant for an extension of your own, set these variables first. The provider may charge you.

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
| `check` | Runs the draft's examples again. This removes an earlier approval |
| `approve` | Records that this person approved this exact version with these results |
| `activate` | Puts the approved draft in use |
| `disable` | Turns off the extension in use |

Only `send` contacts the AI provider, at most twice per message. The assistant can only propose. It has no way to save, approve or turn on anything.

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

`observeCase()` has three rules:

- **Use the real extension with simulated services.** Never touch real data.
- **Report what you saw.** It isn't given the expected result, so don't try to guess it.
- **Report every extension that ran**, in order. A draft can be approved only if its examples ran each of its extensions.

One host can offer several moments, such as "after a loan is added" and "before it's completed". The assistant can then propose several extensions that work together as a [mini-app](https://github.com/rore/keir-core/blob/main/docs/mini-apps.md).

### 2. The provider: which AI to call

`createAuthoringProvider` supports the two models in the table above. To use another model, write an object with a `complete(request)` method. It returns text or one tool call, and the number of tokens used. See the [types](https://github.com/rore/keir-core/blob/main/authoring-sdk/index.d.ts).

The SDK doesn't limit spending. To control it, pass `beforeDispatch` to `createAuthoring`. It runs before each AI request, and the request isn't sent if it returns `false`. If you count money, hold the possible cost before the request and keep the hold until you know what was used.

### 3. The store: where the work is saved

`sqliteStore` keeps the conversation, the draft and the extension in use. Use one database for each independent set of extensions. Everyone with access to it shares one conversation and one active version, so it suits a small group of administrators.

If you need something else, such as private drafts, write your own store. `append` must check the previous version, call the `authorize` function it receives and save, all in one transaction. Daymark does this: it uses the SDK's parts with [its own storage](https://github.com/rore/keir-demo-app/blob/main/docs/read-extension-lifecycle.md#authoring-sdk).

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

The SDK calls `authorize()` again before it saves, so access that was removed in the meantime counts.

## Show it in the browser

`Studio` is an optional React component with the conversation, the proposal, its examples and the decision buttons. It needs React 18 or later and comes without styles.

```jsx
import { Studio } from '@keir/authoring/studio';

<Studio state={state} pending={busy} error={error} act={send} />
```

`act(action, text)` is your function. It sends the action, the text, the current `version` and a new `operationId` to your server, updates `state` with the answer and returns `true` if it worked.

You can also build your own screens from `state`. Show `source.review`, which the SDK writes from the extension itself. The assistant's message is only a summary and can be wrong.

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

A new store has no choice yet, so `selected()` throws. When you set up the application, send `disable` once to start with extensions turned off.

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

**If a reply is lost**, read the state, or send the same command again with the same `operationId`, `version` and text. The SDK then returns the saved state and doesn't repeat the work. If `confirm` was interrupted after it saved the draft, use `check` to finish.

## Compatibility

| | Authoring SDK 0.1.1 |
| --- | --- |
| Runtime | `@keir/runtime-node` 0.5.2 |
| Formats | Source `keir/3`, model `keir-dcm/4`, mini-app `keir-mini-app/1` |
| Included | The compiler (`keir-compiler-java/0.5.0`) and the assistant's instructions (preparation packet, edition 3) |

The SDK is experimental, so its API can change between versions. If you set a spending limit in 0.1.0, move it to `beforeDispatch` before you upgrade. Version 0.1.1 refuses the old setting, so it can't be dropped by accident.
