# Embed Keir authoring

Use `@keir/authoring` to prepare and check a proposed rule, then let a person approve it and turn it on. For example, a host can ask two questions before saving a request: may it proceed, and may it skip manual review?

[Install the matching SDK and runtime archives](../docs/installation.md#install-the-authoring-sdk) from the Core release. Use Node.js 24.14.1 or later and JDK 21 for compilation. React is optional for server-only use.

```js
import { createAuthoring, sqliteStore } from '@keir/authoring';

const studio = createAuthoring({ host, provider, store: sqliteStore(db) });
const state = await studio.read(session);
const next = await studio.command(session, {
  action: 'send', version: state.version, operationId: crypto.randomUUID(), text
});
```

Supply a dedicated `node:sqlite` database per policy scope. The `sqliteStore` example keeps a snapshot per checkpoint, including earlier receipts and examples. It suits a small trusted group of administrators who share the conversation and one active rule set. Daymark uses the same turn, preparation, verification and React modules with its own scoped transactions and selection rules.

- The server sets `actor` and `sessionId` and supplies `authorize()` which throws if access has changed. Pass an `AbortSignal` as `signal` to stop work. Bind mutations to the authenticated origin. Never accept host declarations or evidence from the browser.
- `host` publishes a static catalog, host semantics and isolated operations. It resolves trusted model bytes and runs `observeCase` with synthetic inputs and compiled artifacts. Return observed rows and ordered invocations. Include order in expected facts when it matters. `validateTrace` can check the two agree.
- A provider returns text or one tool call, plus token usage. A host can return `false` from `beforeDispatch` to veto a call. If the host needs a monetary cap, enforce it with the durable dispatch checkpoint and keep uncertain holds until they can be resolved. Successful provider result checkpoints carry token usage. Monetary fields from SDK 0.1.0 are rejected on providers so an old cap cannot be silently dropped.
- A custom store must check the prior version and operation binding, verify live authority before writing, and commit each snapshot atomically. See [the interfaces](index.d.ts).
- Render `Studio` from `@keir/authoring/studio` with `state`, `pending` and an `act(action, text)` callback that sends the current version and a fresh operation ID. After an interrupted command, read the saved state. Replay the same ID and input to read back without repeating work. `confirm` saves and checks. Use `check` to finish an interrupted check. A fresh check clears draft approval. `approve`, `activate` and `disable` are separate human commands.
- Before a protected action, call `studio.selected()`. Only an explicitly disabled policy returns null and permits the native path. Initialize a new scope with `disable` or activate a checked draft before accepting requests. Otherwise use the returned manifest and artifacts with the pinned runtime. Stop on errors. Keep permission checks and writes in the host.

## Compatibility

SDK 0.1.x uses Core runtime 0.5.2 and the checked edition-3 preparation packet: source `keir/3`, model `keir-dcm/4`, producer `keir-compiler-java/0.5.0` and bundle `keir-mini-app/1`. The SDK API is experimental. Earlier checkpoints remain readable; new checkpoints omit the old SDK monetary counter.
