import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { createCompiler } from '@keir/authoring/compiler';
import { digest, json } from '@keir/authoring/identity';
import { clarificationTool, createAuthoringState, runAuthoringTurn } from '@keir/authoring/keir-authoring-agent';
import { miniAppAuthoringHandler, readAuthoringCatalog, resolvePublishedDefinition } from '@keir/authoring/mini-app-authoring';
import { loadPreparationPacket, readPackagedPreparationPacket } from '@keir/authoring/preparation-packet';
import { observe, readBundle, verifyProposal } from '@keir/authoring/verification';
import { host, mayBook } from './host.mjs';
import { savedReply } from './saved-reply.mjs';

const request = 'Refuse a booking with guests if the room does not allow guests.';
const session = { actor: 'admin', sessionId: 'booking', authorize() {} };
const setup = () => ({
  id: host.id,
  models: [host.resolveDefinition().dcmBytes],
  semantics: structuredClone(host.semantics()),
  isolation: host.isolation(),
  observeCase: host.observeCase,
});

const refusalMessage = 'Choose a room that allows guests.';

test('explicit session denial stops reads, SQLite appends, replay and provider dispatch', async () => {
  using db = new DatabaseSync(':memory:');
  const sqlite = sqliteStore(db);
  let allowed = false, phase, admissions = 0, dispatches = 0;
  const denied = { code: 'STALE_CONTEXT' };
  const login = { ...session, async authorize() {
    assert.equal(this, login);
    return allowed;
  } };
  const store = {
    ...sqlite,
    async receipt(id) {
      const receipt = sqlite.receipt(id);
      if (phase === 'replay') allowed = false;
      return receipt;
    },
    async append(next, verify) {
      if (phase === 'verify') allowed = false;
      const saved = await sqlite.append(next, verify);
      if (phase === 'saved') allowed = false;
      return saved;
    },
  };
  const studio = createAuthoring({
    host, store,
    provider: { async complete() { dispatches++; assert.fail('Denied provider dispatch'); } },
    async beforeDispatch() { admissions++; allowed = false; return true; },
  });
  const disable = { action: 'disable', operationId: 'disable', version: 0 };
  await assert.rejects(studio.read(login), denied);
  await assert.rejects(studio.command(login, disable), denied);
  assert.equal(sqlite.read(), null);
  allowed = true;
  phase = 'verify';
  await assert.rejects(studio.command(login, disable), denied);
  assert.equal(sqlite.receipt('disable'), undefined);
  assert.equal(sqlite.read(), null);
  allowed = true;
  phase = 'saved';
  await assert.rejects(studio.command(login, disable), denied);
  const receipt = sqlite.receipt('disable');
  assert.equal(receipt.phase, 'COMPLETE');
  assert.equal(sqlite.read().version, 1);
  allowed = true;
  phase = 'replay';
  await assert.rejects(studio.command(login, disable), denied);
  allowed = true;
  phase = undefined;
  assert.deepEqual((await studio.command(login, disable)).replay, { status: 'COMPLETE' });
  assert.deepEqual(sqlite.receipt('disable'), receipt);
  assert.equal(sqlite.read().version, 1);
  await assert.rejects(studio.command(login, {
    action: 'send', operationId: 'send', version: 1, text: request,
  }), denied);
  assert.equal(admissions, 1);
  assert.equal(dispatches, 0);
  assert.deepEqual(sqlite.receipt('send').phase, { phase: 'ADMIT' });
});

test('synchronous component guards check access before host calls and before disclosure', async () => {
  const { entries } = host.discover();
  const [{ model }] = entries;
  let calls = 0;
  const operations = [
    scope => readAuthoringCatalog({ discover() { calls++; return host.discover(); } }, scope),
    scope => resolvePublishedDefinition({ resolveDefinition() { calls++; return host.resolveDefinition(); } },
      scope, entries, model.digest, 'BeforeBooking'),
  ];
  for (const operation of operations) {
    for (const authorize of [() => false, async () => true, async () => { throw new Error('Async denial'); }]) {
      assert.throws(() => operation({ authorize }), { code: 'STALE_CONTEXT' });
    }
    const thrown = new Error('Denied by host');
    assert.throws(() => operation({ authorize() { throw thrown; } }), error => error === thrown);
  }
  assert.equal(calls, 0);
  for (const operation of operations) {
    let checks = 0;
    const scope = { authorize() { assert.equal(this, scope); return ++checks === 1; } };
    assert.throws(() => operation(scope), { code: 'STALE_CONTEXT' });
    assert.equal(checks, 2);
    assert.ok(operation({ authorize() {} }));
  }
  assert.equal(calls, 4);
  await new Promise(resolve => setImmediate(resolve));
});
const bookInGuestFreeRoom = (selection, guests, modelBytes) => mayBook(selection, { roomId: 'room', guests },
  { user: 'admin', getRoom: () => ({ allowsGuests: false, seats: '8' }), modelBytes });

async function checkOneGuest(selection) {
  const { allowed, message } = await bookInGuestFreeRoom(selection, '1');
  assert.deepEqual({ allowed, message }, { allowed: false, message: refusalMessage });
}

async function book(options, reopenHost = options, { modelBytes, message = refusalMessage, reply = savedReply, extendedHost } = {}) {
  using db = new DatabaseSync(':memory:');
  const store = sqliteStore(db);
  const offered = [];
  const config = { host: options, store, provider: { async complete(input) {
    const { entries, status } = JSON.parse(input.input).currentContext;
    offered.push({ entries, status, tools: input.tools.map(tool => tool.name) });
    return reply.complete(input);
  } } };
  const studio = createAuthoring(config);
  const extended = extendedHost && createAuthoring({ ...config, host: extendedHost });
  let state = await studio.read(session);
  for (const action of ['send', 'confirm', 'approve', 'activate']) {
    state = await studio.command(session, { action, operationId: action, version: state.version,
      ...(action === 'send' && { text: request }) });
    if (action === 'send') {
      assert.ok(state.proposal);
      if (extended) assert.equal((await extended.read(session)).proposal, undefined);
    }
  }
  const selected = await studio.selected();
  assert.ok(selected);
  const reopened = createAuthoring({ ...config, host: reopenHost });
  assert.equal((await reopened.read(session)).selection.status, 'LIVE');
  assert.deepEqual(await reopened.selected(), selected);
  const { manifestBytes, artifacts, bundleDigest } = selected;
  const nearMiss = await bookInGuestFreeRoom(selected, '0', modelBytes);
  const refusal = await bookInGuestFreeRoom(selected, '2', modelBytes);
  assert.equal(nearMiss.allowed, true);
  assert.equal(refusal.allowed, false);
  assert.equal(refusal.message, message);
  if (!modelBytes) await checkOneGuest(selected);
  if (extended) {
    const before = store.read();
    assert.equal((await extended.read(session)).selection.status, 'BLOCKED');
    await assert.rejects(extended.selected(), { code: 'STALE_CONTEXT' });
    assert.deepEqual(store.read(), before);
  }
  const { passed, eligible, cases } = state.active.evidence;
  assert.equal(passed, true);
  assert.equal(eligible, true);
  return { offered, manifestBytes, artifacts, bundleDigest, cases, nearMiss, refusal, programs: state.active.source.programs };
}

test('fixed and dynamic bookings agree, and the one-guest holdout catches threshold drift', async () => {
  const fixed = setup();
  fixed.models = [Buffer.from(JSON.stringify(JSON.parse(fixed.models[0]), null, 2))];
  const dynamic = { ...host, models: new Map() };
  const checked = await book(fixed);
  assert.deepEqual(checked, await book(host, dynamic));

  // Compile the negative control directly. It does not need a proposal, approval or selection.
  const [{ entrypoint, source }] = checked.programs;
  const wrong = source.replace('input.guests > 0', 'input.guests > 1');
  assert.notEqual(wrong, source);
  const definition = host.resolveDefinition();
  const compiler = createCompiler({ modelBytes: definition.dcmBytes }, { definitionForPins: () => definition });
  const { artifact, diagnostics } = await compiler.compile(Buffer.from(wrong));
  assert.deepEqual(diagnostics, []);
  assert.ok(artifact);
  const manifestBytes = Buffer.from(json({ format: 'keir-mini-app/1', hooks: { [entrypoint]: digest(artifact) } }));
  await assert.rejects(checkOneGuest({ manifestBytes, artifacts: { [entrypoint]: artifact } }), {
    code: 'ERR_ASSERTION', actual: { allowed: true, message: '' },
  });
});

test('fixed and component catalogs resolve distinct versions of the same hook exactly', async () => {
  const hook = 'BeforeBooking';
  const original = host.resolveDefinition();
  const first = JSON.parse(original.dcmBytes);
  const second = { ...first, domain: { ...first.domain, version: '2' } };
  const definitions = [first, second].map(model => {
    const dcmBytes = Buffer.from(json(model));
    const modelRef = { ...original.pins.modelRef, digest: digest(dcmBytes), domainVersion: model.domain.version };
    return { ...original, dcmBytes, pins: { ...original.pins, modelRef, modelDigest: modelRef.digest } };
  });
  const entries = definitions.map(({ dcmBytes, pins }) => {
    const { format, domain, types, entrypoints, capabilities } = JSON.parse(dcmBytes);
    return { model: pins.modelRef, format, domain, types, entrypoints, capabilities };
  });
  const models = definitions.map(({ dcmBytes }) => dcmBytes);
  let definitionReads = 0;
  const component = { ...host, discover: () => ({ snapshot: 'twoVersions', status: 'COMPLETE', entries }),
    resolveDefinition({ model, entrypoint }) {
      definitionReads++;
      return definitions.find(({ pins }) => pins.modelRef.digest === model && pins.hook === entrypoint);
    } };
  const scope = { authorize() {} };
  const [older, newer] = entries.map(({ model }) => model.digest);
  for (const catalog of [[entries[0]], [entries[0], { ...entries[0], types: {} }], [{ ...entries[0], types: {} }, entries[0]]])
    assert.equal(resolvePublishedDefinition(component, scope, catalog, catalog.length === 1 ? newer : older, hook), null);
  assert.equal(resolvePublishedDefinition(component, scope, entries, newer, 'WrongHook'), null);
  assert.equal(definitionReads, 0);
  for (const definition of [
    { ...definitions[1], dcmBytes: models[0] },
    { ...definitions[1], pins: original.pins },
    { ...definitions[1], pins: { ...definitions[1].pins, hook: 'WrongHook' } },
  ]) assert.equal(resolvePublishedDefinition({ resolveDefinition: () => definition }, scope, entries, newer, hook), null);

  const fixed = setup();
  const semantics = { ...fixed.semantics, domains: entries.map(({ domain }) => domain) };
  const isolation = fixed.isolation;
  const packet = await loadPreparationPacket(await readPackagedPreparationPacket({ shared: true }), { shared: true });
  const described = packet.readHostSemantics(semantics, entries);
  assert.equal(described.problem, undefined);
  const compiler = createCompiler();
  const { snapshot } = component.discover();
  const base = digest('booking versions');
  const resolveDefinition = (model, entrypoint) =>
    resolvePublishedDefinition(component, scope, entries, model, entrypoint);
  function componentSend(provider, observeCase) {
    const ids = { ownerId: 'admin', conversationId: 'booking', sessionId: 'booking', runId: 'booking' };
    const handler = miniAppAuthoringHandler(packet, { compiler, resolveDefinition, base, hostId: host.id,
      target: host.id, isolation, isolationDigest: digest(json(isolation)),
      snapshot: () => snapshot, described: () => described, check() {}, validatePlan() {},
      examine: (prepared, altered, { signal }) => verifyProposal(packet, prepared, altered, {
        compiler, resolveDefinition, hostId: host.id, isolation, check() {}, signal,
        run: ({ scenario, ...source }) => observe(readBundle(source, resolveDefinition), scenario,
          { host: { observeCase }, isolation, actor: ids.ownerId, target: host.id, signal }),
      }),
    });
    return runAuthoringTurn({ provider, state: createAuthoringState(ids),
      context: { ...ids, current: () => true, checkpoint() {} },
      input: { id: 'send', text: request, expectedVersion: 0 },
      host: { readDraft: () => ({ revisionId: null, draftVersion: 0, suiteDigest: null }),
        discover: () => ({ ...described, base, snapshot }) },
      instructions: packet.instructions, discoverBeforeReply: true,
      tools: [clarificationTool, packet.prepareCandidateTool(isolation, entries, { base, snapshot })],
      hostTools: { prepare_candidate: handler }, maxProviderCalls: 1,
    });
  }
  for (const [index, entry] of entries.entries()) {
    const resolved = resolvePublishedDefinition(component, scope, entries, entry.model.digest, hook);
    assert.deepEqual(resolved, definitions[index]);
    const modelBytes = models[index];
    const message = index === 0 ? refusalMessage : 'Choose a room with guest access.';
    const observeCase = input => host.observeCase(input, modelBytes);
    const combined = { ...fixed, models, semantics, observeCase };
    const reply = { async complete(input) {
      const body = JSON.parse(input.input);
      assert.deepEqual(body.currentContext.entries.map(({ model }) => model.digest).sort(), [older, newer].sort());
      body.currentContext.entries = body.currentContext.entries.filter(({ model }) => model.digest === entry.model.digest);
      const response = await savedReply.complete({ ...input, input: json(body) });
      const { candidate } = response.calls[0].arguments;
      candidate.programs[0].return.find(({ name }) => name === 'message').value.cel = `refused ? '${message}' : ''`;
      candidate.cases[0].actions[0].facts.message = message;
      return response;
    } };
    const options = { modelBytes, message, reply };
    const staticResult = await book(combined, { ...combined, models: [...models].reverse() }, options);
    const result = await componentSend(reply, observeCase);
    assert.equal(result.code, undefined);
    assert.equal(digest(result.proposal.artifacts[hook]), digest(staticResult.artifacts[hook]));
    assert.deepEqual(staticResult.programs.map(({ model, entrypoint }) => ({ model, entrypoint })),
      [{ model: entry.model.digest, entrypoint: hook }]);
    const artifact = JSON.parse(staticResult.artifacts[hook]);
    assert.equal(artifact.compiler, resolved.pins.compiler);
    assert.equal(artifact.modelRef.digest, entry.model.digest);
  }
  const readsBeforeDuplicate = definitionReads;
  const duplicateProgram = await componentSend({ async complete(input) {
    const response = await savedReply.complete(input);
    const { programs } = response.calls[0].arguments.candidate;
    const other = entries.find(({ model }) => model.digest !== programs[0].model);
    programs.push({ ...programs[0], model: other.model.digest, domain: other.domain });
    return response;
  } }, () => assert.fail('A duplicate hook must be rejected before running examples'));
  assert.equal(duplicateProgram.code, 'SHARED_OFFER_INVALID');
  assert.deepEqual(duplicateProgram.diagnostics, [{ code: 'INVALID_CANDIDATE', path: '/candidate/programs' }]);
  assert.equal(duplicateProgram.proposal, undefined);
  assert.equal(definitionReads, readsBeforeDuplicate);
  await book(fixed, fixed, { extendedHost: { ...fixed, models, semantics } });
});

test('bad setup stays outside the provider and dispatch checkpoint', async () => {
  using db = new DatabaseSync(':memory:');
  const store = sqliteStore(db);
  const verify = async (mutate, path) => {
    const host = setup();
    let appends = 0;
    mutate(host);
    await assert.rejects(async () => {
      const studio = createAuthoring({ host, store: { ...store, append(...args) { appends++; return store.append(...args); } },
        provider: { complete() { assert.fail('provider dispatch'); } },
        beforeDispatch() { assert.fail('dispatch checkpoint'); } });
      await studio.command(session, { action: 'send', text: request, version: 0, operationId: 'send' });
    }, { path });
    assert.equal(appends, 0);
    assert.equal(store.read(), null);
  };
  await verify(host => { host.models = [Buffer.from('{"format":"keir-dcm/4","format":"keir-dcm/4"}')]; }, '/host/models/0');
  await verify(host => { host.models.push(host.models[0]); }, '/host/models/1');
  await verify(host => {
    const second = JSON.parse(host.models[0]);
    second.types.Room.fields.hasWindow = 'Boolean';
    host.models.push(Buffer.from(json(second)));
  }, '/host/models/1');
  await verify(fixed => { fixed.discover = host.discover; }, '/host/models');
  await verify(fixed => { Object.assign(fixed, { discover: host.discover, resolveDefinition: host.resolveDefinition }); }, '/host/models');
  await verify(host => {
    const second = JSON.parse(host.models[0]);
    second.domain.id = 'example.other';
    host.models.push(Buffer.from(JSON.stringify(second)));
  }, '/host/models/1');
  await verify(host => { host.semantics.version = 0; }, '/host/semantics/version');
  await verify(host => { host.isolation.operations[0].entrypoints = ['Missing']; }, '/host/isolation/operations/0/entrypoints');
  await verify(host => { host.isolation.operations[0].entrypoints = Array(1); }, '/host/isolation/operations/0/entrypoints');
  await verify(host => { host.isolation.operations[0].observation = { type: 'unknown' }; }, '/host/isolation/operations/0/observation');
  await verify(host => { host.isolation.initial = { type: 'string' }; }, '/host/isolation/initial');
  await verify(host => { host.isolation.initial = false; }, '/host/isolation/initial');
  await verify(host => { host.isolation.operations[0].input = { type: 'number' }; }, '/host/isolation/operations/0/input');
  await verify(host => { host.isolation.operations[0].observation = { type: 'boolean' }; }, '/host/isolation/operations/0/observation');
  await verify(host => {
    host.isolation.operations[0].observation = { type: 'object', properties: {}, additionalProperties: false };
  }, '/host/isolation/operations/0/observation');
  await verify(host => { host.isolation.initial = { const: 'room' }; }, '/host/isolation/initial');
  await verify(host => { host.isolation.operations[0].input = { enum: ['a', 'b'] }; }, '/host/isolation/operations/0/input');
  await verify(host => { host.isolation.operations[0].observation = { const: {} }; }, '/host/isolation/operations/0/observation');
  await verify(host => {
    host.isolation.initial = { const: {}, enum: [null, { room: 'a' }] };
  }, '/host/isolation/initial');
  await verify(host => {
    host.isolation.operations[0].observation = { type: 'object', enum: [{}, { saved: true }], required: ['message'] };
  }, '/host/isolation/operations/0/observation');
});

test('a fixed catalog with no usable hooks allows discussion only', async () => {
  const noDescriptions = fixed => { Object.assign(fixed.semantics, { events: {}, operations: {}, fields: {} }); };
  const noOperations = fixed => { fixed.isolation.operations = []; };
  const setupOnly = fixed => { fixed.isolation.operations[0].entrypoints = []; };
  const noModels = fixed => { fixed.models = []; noDescriptions(fixed); fixed.semantics.domains = []; noOperations(fixed); };
  for (const configure of [noDescriptions, noOperations, setupOnly, noModels]) {
    using db = new DatabaseSync(':memory:');
    const fixed = setup();
    configure(fixed);
    let calls = 0;
    const studio = createAuthoring({ host: fixed, store: sqliteStore(db), provider: { async complete(input) {
      calls++;
      const { entries, status } = JSON.parse(input.input).currentContext;
      assert.deepEqual(entries, []);
      assert.equal(status, configure === noModels ? 'COMPLETE' : 'PARTIAL');
      assert.deepEqual(input.tools.map(tool => tool.name), ['ask_clarification']);
      return { text: 'No described rule is available.', calls: [], usage: { inputTokens: 0, outputTokens: 0 } };
    } } });
    const result = await studio.command(session, { action: 'send', text: request, version: 0, operationId: 'send' });
    assert.equal(calls, 1);
    assert.equal(result.proposal, undefined);
  }
});

test('a reduced offer can still check a reachable hook with a setup-only action', async () => {
  using db = new DatabaseSync(':memory:');
  const fixed = setup();
  const model = JSON.parse(fixed.models[0]);
  model.domain.id = 'example.rescheduling';
  model.entrypoints = { BeforeReschedule: model.entrypoints.BeforeBooking };
  fixed.models.push(Buffer.from(JSON.stringify(model)));
  fixed.semantics.domains.push(model.domain);
  fixed.semantics.events.BeforeReschedule = { ...fixed.semantics.events.BeforeBooking, label: 'Before rescheduling' };
  const [book] = fixed.isolation.operations;
  const facts = { saved: true };
  fixed.isolation.operations.push({ id: 'bookings.setup', entrypoints: [], input: { const: {} },
    observation: { enum: [null, [], {}, facts] } });
  fixed.observeCase = async input => {
    const [setup, ...actions] = input.actions;
    assert.equal(setup.operation, 'bookings.setup');
    const { rows, ...result } = await host.observeCase({ ...input, actions });
    return { ...result, rows: [{ step: setup.id, state: 'KNOWN', facts }, ...rows] };
  };
  const store = sqliteStore(db);
  const studio = createAuthoring({ host: fixed, store, provider: { async complete(input) {
    const context = JSON.parse(input.input).currentContext;
    assert.equal(context.status, 'PARTIAL');
    assert.deepEqual(context.entries.flatMap(entry => Object.keys(entry.entrypoints)), ['BeforeBooking']);
    assert.equal(context.semantics.events.BeforeReschedule, undefined);
    assert.deepEqual(context.isolation.operations.map(operation => operation.id), [book.id, 'bookings.setup']);
    const reply = await savedReply.complete(input);
    for (const example of reply.calls[0].arguments.candidate.cases)
      example.actions.unshift({ id: 'Setup', operation: 'bookings.setup', args: '{}', facts: JSON.stringify(facts) });
    return reply;
  } } });
  const offered = await studio.command(session, { action: 'send', text: request, version: 0, operationId: 'send' });
  assert.ok(offered.proposal);
  const confirmed = await studio.command(session, { action: 'confirm', version: offered.version, operationId: 'confirm' });
  assert.equal(confirmed.draft.evidence.eligible, true);
  assert.ok(confirmed.draft.evidence.cases.every(item => item.rows[0].step === 'Setup'));
});

test('inspection and pending offers reject preparation before tool dispatch and retain the failed turn', async () => {
  using db = new DatabaseSync(':memory:');
  const store = sqliteStore(db);
  const dispatches = [];
  let calls = 0, malicious = false, noChange = false;
  const replacementMessage = 'Pick a room where guests are welcome.';
  const wordingEdit = `Change the refusal message to “${replacementMessage}”`;
  const studio = createAuthoring({ host, store: { ...store, append(next, authorize) {
    if (next.phase?.phase === 'DISPATCH') dispatches.push(next.phase.kind);
    return store.append(next, authorize);
  } }, provider: { async complete(input) {
    calls++;
    const { currentContext, transcript, currentUserMessage } = JSON.parse(input.input);
    if (malicious) {
      assert.deepEqual(input.tools.map(tool => tool.name), ['ask_clarification']);
      return savedReply.complete(input);
    }
    if (currentContext.explainOnly) {
      assert.ok(transcript.messages.some(({ text }) => text.includes('No draft was saved.')));
      return { text: 'Nothing was saved.', calls: [], usage: { inputTokens: 0, outputTokens: 0 } };
    }
    const reply = await savedReply.complete(input);
    if (currentContext.editSource) {
      const { kind, id } = currentContext.editSource;
      assert.equal(kind, 'proposal');
      const args = reply.calls[0].arguments;
      args.change = { kind, id, quote: currentUserMessage, change: 'Change only the refusal message.', changeDefaults: false };
      if (!noChange) {
        args.candidate.programs[0].return[1].value.cel = `refused ? '${replacementMessage}' : ''`;
        args.candidate.cases[0].actions[0].facts.message = replacementMessage;
      }
    }
    return reply;
  } } });
  const send = (operationId, version, options) => ({ action: 'send', operationId, version, text: request, ...options });
  const initial = send('create', 0, { explainOnly: false });
  const offered = await studio.command(session, initial);
  assert.deepEqual((await studio.command(session, send('create', 0))).replay, { status: 'COMPLETE' });
  assert.equal(calls, 1);
  malicious = true;
  const origins = [];
  for (const options of [{ explainOnly: true }, {}]) {
    const request = send(`fail-${origins.length}`, (await studio.read(session)).version, options);
    dispatches.length = 0;
    await assert.rejects(studio.command(session, request), { code: 'INVALID_TOOL_ARGUMENTS' });
    assert.deepEqual(dispatches, ['provider']);
    const privateRow = store.read().messages.at(-1);
    origins.push(privateRow.rejection.version);
    assert.equal(privateRow.rejection.requestId, request.operationId);
    assert.equal(privateRow.rejection.version, request.version + 1);
    assert.deepEqual((await studio.command(session, request)).proposal, offered.proposal);
    assert.equal((await studio.read({ ...session, sessionId: 'other' })).messages.length, 0);
  }
  assert.equal(new Set(origins).size, 2);
  const afterFailures = await studio.read(session);
  await assert.rejects(studio.command(session, send('stale-choice', afterFailures.version, {
    edit: { kind: 'proposal', id: 'wrong' },
  })), { code: 'STALE_CONTEXT' });
  assert.equal(calls, 3);
  malicious = false;
  const answered = await studio.command(session, send('ask', afterFailures.version, { explainOnly: true }));
  assert.deepEqual(answered.proposal, offered.proposal);
  assert.equal(answered.messages.filter(({ text }) => text.includes('No draft was saved.')).length, 2);
  const replace = { text: wordingEdit, edit: { kind: 'proposal', id: offered.proposal.id } };
  noChange = true;
  await assert.rejects(studio.command(session, send('same-offer', answered.version, replace)), { code: 'SHARED_OFFER_INVALID' });
  const unchanged = await studio.read(session);
  assert.deepEqual(unchanged.proposal, offered.proposal);
  noChange = false;
  const edit = send('edit', unchanged.version, replace);
  const replacement = await studio.command(session, edit);
  assert.notEqual(replacement.proposal.id, offered.proposal.id);
  assert.equal(replacement.proposal.source.cases[0].expected[0].facts.message, replacementMessage);
  await assert.rejects(studio.command(session, { ...edit, edit: { kind: 'proposal', id: replacement.proposal.id } }), { code: 'STALE_CONTEXT' });
});

test('an unavailable callback catalog without semantics still supports discussion', async () => {
  using db = new DatabaseSync(':memory:');
  const studio = createAuthoring({
    host: { ...host, discover: () => ({ entries: [], status: 'UNAVAILABLE', snapshot: 'offline' }),
      semantics: () => null, isolation: () => ({ initial: {}, operations: [] }) },
    store: sqliteStore(db),
    provider: { async complete({ tools }) {
      assert.deepEqual(tools.map(tool => tool.name), ['ask_clarification']);
      return { text: 'No catalog is available.', calls: [], usage: { inputTokens: 0, outputTokens: 0 } };
    } },
  });
  const state = await studio.command(session, { action: 'send', version: 0, operationId: 'offline', text: 'What is available?' });
  assert.equal(state.messages.at(-1).text, 'No catalog is available.');
});
