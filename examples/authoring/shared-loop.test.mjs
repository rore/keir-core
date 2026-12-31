import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { AuthoringError, createAuthoringProvider } from '@keir/authoring/authoring-provider';
import { createCompiler } from '@keir/authoring/compiler';
import { digest, json } from '@keir/authoring/identity';
import { withCorrectionExplanation } from '@keir/authoring/authoring-transcript';
import { clarificationTool, createAuthoringState, runAuthoringTurn } from '@keir/authoring/keir-authoring-agent';
import { miniAppAuthoringHandler } from '@keir/authoring/mini-app-authoring';
import { loadPreparationPacket, readPackagedPreparationPacket } from '@keir/authoring/preparation-packet';
import { linkWitness, observe, readBundle, validInvocations, verifyProposal, witnessesLink } from '@keir/authoring/verification';
import { bindModel, invokeProgram } from '@keir/runtime-node';
import { prepareMiniApp } from '@keir/runtime-node/mini-app';

const directory = process.env.KEIR_LOT_FIXTURE ?? new URL('../java-host/lot-verification/', import.meta.url);
const load = name => JSON.parse(readFileSync(new URL(`${name}.json`, directory), 'utf8')
  .replaceAll('LotReceived', 'ParcelArrived').replaceAll('BeforeLotRelease', 'BeforeParcelDispatch')
  .replaceAll('lot.mark', 'parcel.flag').replaceAll('policy.get', 'parcel.status'));
const [arrive, dispatch] = ['ParcelArrived', 'BeforeParcelDispatch'];
const models = ['receive-dcm', 'release-dcm'].map(load);
const bytes = models.map(model => Buffer.from(json(model)));
const entries = models.map(({ format, domain, types, entrypoints, capabilities }, index) => ({
  model: { digest: digest(bytes[index]), domainId: domain.id, domainVersion: domain.version },
  format, domain, types, entrypoints, capabilities,
}));
const definitions = entries.map(({ model, entrypoints }, index) => ({ definitionId: `parcel-${index}`, dcmBytes: bytes[index],
  pins: { modelRef: model, hook: Object.keys(entrypoints)[0], compiler: 'keir-compiler-java/0.5.0' } }));
const resolveDefinition = (model, hook) => definitions.find(({ pins }) => pins.hook === hook && pins.modelRef.digest === model);
const schema = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const string = { type: 'string' }, boolean = { type: 'boolean' };
const isolation = { initial: schema({}), operations: [
  { id: 'parcels.arrive', entrypoints: [arrive], input: schema({ lot: string, labels: { type: 'array', items: string }, receivedAt: string }),
    observation: schema({ flagged: boolean }) },
  { id: 'parcels.dispatch', entrypoints: [dispatch], input: schema({ lot: string }), observation: schema({ allowed: boolean, message: string }) },
] };
const actor = 'tester', target = 'example.parcels';
const session = { actor, sessionId: 'session', authorize() {} };

async function observeCase({ actions, manifestBytes, artifacts, caseDigest, signal }, nested) {
  const flags = new Set();
  let nestedCheck;
  const bound = Object.fromEntries(definitions.map(({ pins, dcmBytes }, index) => {
    const [name] = Object.keys(models[index].capabilities);
    const { boundModel, diagnostic } = bindModel(dcmBytes, { [name]: { version: '1', mode: 'simulation', keyType: models[index].hostKey.type,
       async invoke(args, _protectedArgs, _remainingMs, context) {
         if (index === 0) {
           flags.add(args.lot);
           if (nested) await nestedCheck(args.lot);
          return { kind: 'SUCCESS', value: { lot: args.lot }, effect: 'CONFIRMED' };
        }
        return { kind: 'SUCCESS', value: { restricted: flags.has(context.event.source) } };
      },
    } });
    assert.ok(boundModel, diagnostic?.code);
    return [pins.hook, boundModel];
  }));
  const bundle = prepareMiniApp(manifestBytes, artifacts, bound);
  const rows = [], invocations = [];
  for (const { id, operation, args } of actions) {
    const entrypoint = isolation.operations.find(item => item.id === operation).entrypoints[0];
    const invoke = (hook, input, key) => invokeProgram(bundle.hooks[hook], input, { event: { id: key, source: input.lot },
      requestKey: key, bindings: { actorId: actor }, deadline: { clock: { nowMs: () => 0 }, expiresAtMs: 1000 } });
    invocations.push({ entrypoint, step: id });
    nestedCheck = async lot => {
      const checked = await invoke(dispatch, { lot }, `${id}Nested`);
      assert.equal(checked.classification, 'COMPLETED');
      invocations.push({ entrypoint: dispatch, step: id, nested: { from: arrive, writeStep: 'flag' } });
    };
    const outcome = await invoke(entrypoint, args, id);
    signal?.throwIfAborted();
    assert.equal(outcome.classification, 'COMPLETED');
    rows.push({ step: id, state: 'KNOWN', facts: entrypoint === arrive ? { flagged: flags.has(args.lot) }
      : { allowed: outcome.result.decision === 'ALLOW', message: outcome.result.message ?? '' } });
  }
  return { bundleDigest: bundle.bundleDigest, caseDigest, rows, invocations };
}

const message = 'Wait for inspection.';
function candidate(base, snapshot, { broken, sibling, independent } = {}) {
  const literal = literal => ({ literal }), cel = cel => ({ cel });
  const row = (name, value) => ({ name, value });
  const at = '2026-10-01T12:00:00.000Z';
  const program = (index, entrypoint, name, steps, result) => ({ model: entries[index].model.digest, domain: entries[index].domain,
    entrypoint, name, steps, return: result });
  const actions = (lot, flagged) => [
    { id: `Receive${lot}`, operation: 'parcels.arrive', args: { lot, labels: flagged ? ['customs'] : [], receivedAt: at }, facts: { flagged } },
    { id: `Dispatch${lot}`, operation: 'parcels.dispatch', args: { lot },
      facts: { allowed: !flagged || !!independent, message: flagged && !independent ? message : '' } },
  ];
  return { base, snapshot, agreement: { outcomes: [independent ? 'Flag parcels without blocking dispatch.' : 'Do not dispatch a flagged parcel.'],
    exclusions: [], dependencies: [{ outcome: 1, hooks: [arrive, dispatch], mode: independent ? 'independent' : 'linked',
      links: independent ? [] : [{ relationship: 0, from: { hook: arrive, step: 'flag' }, to: { hook: dispatch, step: 'policy' }, example: 'Both' }] }] },
  programs: [
    program(0, arrive, 'flag-parcel', [
      { id: 'inspect', let: cel('size(input.labels) > 0') },
      { id: 'flag', call: 'parcel.flag', when: 'inspect', onError: [],
        args: [row('lot', cel(broken === 'call' ? 'input.lott' : 'input.lot')), row('at', cel(sibling ? `timestamp("${at}")` : 'input.receivedAt'))] },
    ], [row('flagged', cel('inspect'))]),
    program(1, dispatch, 'delay-dispatch', [{ id: 'policy', call: 'parcel.status', args: [], when: null, onError: [] }], [
      row('decision', independent ? cel('"ALLOW"')
        : cel(`${broken === 'return' ? 'policy.restrictd' : 'policy.restricted'} ? "DENY" : "ALLOW"`)),
      row('message', independent ? literal('') : cel(`policy.restricted ? "${sibling && broken !== 'call' ? 'Still waiting.' : message}" : ""`)),
    ]),
  ], cases: [{ id: 'Both', initial: {}, actions: [...actions('One', true), ...actions('Two', false)] }] };
}

const packet = await loadPreparationPacket(await readPackagedPreparationPacket({ shared: true }), { shared: true });
assert.ok(packet);
const compiler = createCompiler();
async function exercise(path, { relationships = load('semantics').relationships, first, retry, independent, correction, correctionText,
  clarify, nested, renewal, inspectLinkRefusal, omitWitness, forbidLinkRepair } = {}) {
  const semantics = { ...load('semantics'), relationships: nested ? [{
    kind: 'causality', from: 'parcel.flag', during: arrive, to: dispatch,
    fact: 'Flagging also checks whether dispatch must wait.', condition: 'A parcel is flagged.',
    sameObject: 'The parcel being flagged.', holds: 'While handling the flag.',
  }] : relationships };
  const scopedIsolation = nested ? { ...isolation, operations: [{
    ...isolation.operations[0], entrypoints: [arrive, dispatch],
    nestedInvocation: { version: 1, from: arrive, capability: 'parcel.flag', to: dispatch },
  }, isolation.operations[1]] } : isolation;
  const text = clarify ? 'Hold parcels with the required labels.' : 'Review dispatch';
  const question = 'Which labels should trigger the hold?';
  const calls = [], hints = [];
  const host = { async observeCase(input) {
    assert.ok(!forbidLinkRepair, 'An invalid link must fail before running examples');
    const result = await observeCase(input, nested);
    if (omitWitness) result.invocations = result.invocations.filter(({ entrypoint }) => entrypoint !== dispatch);
    const first = input.actions[0].id;
    if ((correction === 'unavailable' && first === 'AddedReceive') || first === 'UnavailableReceive')
      result.rows = result.rows.map(({ step }) => ({ step, state: 'UNKNOWN' }));
    if (correction === 'mixed' && first === 'AddedReceive')
      result.rows[1] = { step: result.rows[1].step, state: 'UNKNOWN' };
    if (correction === 'malformed' && first === 'AddedReceive')
      result.rows[1].step = 'WrongStep';
    return result;
  } };
  const reply = { async complete(request) {
    const next = calls.length === 0 ? first : retry;
    calls.push(request.tools.map(tool => tool.name));
     if (request.toolResult) {
       if (inspectLinkRefusal) assert.doesNotMatch(request.toolResult.output, /"linkClaims"|"fromHook"|"toHook"/);
       hints.push(JSON.parse(request.toolResult.output).next);
     }
    const repairing = calls.length > 1;
    const usage = { inputTokens: 0, outputTokens: 0 };
    if (repairing && (correction === 'text' || correctionText !== undefined)) {
      return { text: correctionText ?? 'No more examples.', usage, calls: [] };
    }
    if (repairing && correction === 'timeout') throw new AuthoringError('PROVIDER_TIMEOUT');
    const message = request.input ? JSON.parse(request.input) : null;
    const context = message?.currentContext ?? message?.renewedContext?.currentContext ?? { base, snapshot };
    if (!repairing) {
      const clarification = request.tools.find(tool => tool.name === 'ask_clarification');
      assert.match(clarification.description, /read the applicable event failure policy/);
      assert.match(clarification.description, /optional error handler is not a choice/);
      assert.match(clarification.description, /failed read is not a successful negative result/);
      assert.match(request.instructions, /leave the onError array empty even if errors are declared/);
      assert.match(request.instructions, /Preserve existing failure behavior on edits/);
      assert.deepEqual(context.semantics.events[dispatch], semantics.events[dispatch]);
      assert.deepEqual(context.entries.flatMap(entry => Object.keys(entry.entrypoints)).sort(), [dispatch, arrive]);
      assert.deepEqual(Object.keys(request.tools.find(tool => tool.name === 'prepare_candidate').parameters.properties), ['candidate']);
      assert.doesNotMatch(JSON.stringify([request.instructions, request.tools, context]),
        /Daymark|TaskBefore|TaskCreated|taskView|includeProjects|excludeProjects|projectReferences|excludedProjects/);
    }
    if (clarify) return { text: '', usage, calls: [{ id: 'clarify', name: 'ask_clarification', arguments: { question } }] };
    base = context.base;
    snapshot = context.snapshot;
    const proposed = candidate(base, snapshot, { ...next, independent: next?.independent ?? independent });
    const link = proposed.agreement.dependencies[0].links[0];
    if (inspectLinkRefusal) {
      proposed.agreement.outcomes.push('The parcel restriction also governs the second check.');
      proposed.agreement.dependencies.push({ ...structuredClone(proposed.agreement.dependencies[0]), outcome: 2 });
    }
    if (nested) link.to.step = null;
    if (next?.link === 'wrong-index') link.relationship = 7;
    if (next?.link === 'wrong-step') link.to.step = 'notTheRead';
    if (next?.link === 'other-step') link.to.step = 'notAReadEither';
    if (next?.link === 'reversed') [link.from, link.to] = [link.to, link.from];
    if (correction) {
      proposed.programs[0].steps[0].let.cel += ' && size(input.labels) < 9';
      if (repairing) {
        const [receive, release] = structuredClone(proposed.cases[0].actions);
        receive.id = 'AddedReceive';
        release.id = 'AddedDispatch';
        if (['contradicted', 'last-unavailable', 'first-unavailable', 'mixed', 'malformed'].includes(correction))
          receive.facts.flagged = false;
        if (correction === 'append') {
          receive.args.labels = Array(9).fill('customs');
          receive.facts.flagged = false;
          release.facts = { allowed: true, message: '' };
        }
        const added = { id: 'Added', initial: {}, actions: [receive, release] };
        const unavailable = { id: 'Unavailable', initial: {}, actions: structuredClone(proposed.cases[0].actions.slice(0, 2)) };
        unavailable.actions[0].id = 'UnavailableReceive';
        unavailable.actions[1].id = 'UnavailableDispatch';
        if (correction === 'first-unavailable') proposed.cases.push(unavailable);
        proposed.cases.push(added);
        if (correction === 'last-unavailable') proposed.cases.push(unavailable);
      }
    }
    return { text: '', usage, calls: [{ id: `call-${calls.length}`, name: 'prepare_candidate', arguments: { candidate: proposed } }] };
  } };
  let base = digest('base'), snapshot = 'parcels';
  if (path === 'fixed') {
    using db = new DatabaseSync(':memory:');
    const store = sqliteStore(db);
    const studio = createAuthoring({ host: { id: target, models: bytes, semantics, isolation: scopedIsolation, ...host }, store, provider: reply, compiler });
    try {
      const state = await studio.command(session, { action: 'send', operationId: 'input', version: 0, text });
      const proposal = store.read().proposal;
      if (clarify) {
        assert.ok(!proposal);
        assert.ok(!state.draft);
        return { question: store.read().messages.at(-1).text, calls };
      }
      assert.ok(state.proposal);
      const checked = await studio.command(session, { action: 'confirm', operationId: 'confirm', version: state.version });
      assert.equal(checked.draft.evidence.eligible, true);
      return { proposal, calls, hints, message: store.read().messages.findLast(item => item.role === 'assistant')?.text };
    } catch (error) {
      const failure = store.read()?.messages.at(-1);
      return { proposal: store.read()?.proposal, error: error.code, diagnostics: error.diagnostics,
        failure: failure?.rejection?.preparationCode, calls, hints, message: failure?.text };
    }
  }
  const described = packet.readHostSemantics(semantics, entries);
  assert.equal(described.problem, undefined);
  const handler = miniAppAuthoringHandler(packet, { compiler, resolveDefinition, target, base, isolation: scopedIsolation,
    isolationDigest: digest(json(scopedIsolation)), hostId: target,
    snapshot: () => snapshot, described: () => described, check() {}, validatePlan() {},
    examine: (prepared, altered, { signal }) => verifyProposal(packet, prepared, altered, { compiler, resolveDefinition, hostId: target,
      isolation: scopedIsolation, check() {}, signal, run: ({ programs, artifacts, scenario, preparation }) =>
        observe(readBundle({ programs, artifacts, preparation }, resolveDefinition), scenario,
          { host, isolation: scopedIsolation, actor, target, signal }) }),
  });
  const ids = { ownerId: actor, conversationId: 'component', sessionId: 'session', runId: 'component' };
  const provider = renewal ? createAuthoringProvider({ status: 'ready', provider: 'openai', model: 'gpt-5.6-terra', apiKey: 'unused' }, {
    async fetchImpl(_url, { body }) {
      const { input, tools, instructions } = JSON.parse(body);
      const request = JSON.parse(input[0].content);
      renewal.requests.push({ request, bytes: Buffer.byteLength(body), items: input.length });
      const response = await reply.complete({ input: input[0].content, tools, instructions });
      const output = response.calls.map(({ id, name, arguments: args }) =>
        ({ type: 'function_call', call_id: id, name, arguments: JSON.stringify(args) }));
      if (calls.length === 1) {
        renewal.original = JSON.parse(output[0].arguments);
        output.unshift({ type: 'reasoning', encrypted_content: 'x'.repeat(80_000) });
      }
      return Response.json({ status: 'completed', output, usage: { input_tokens: 10, output_tokens: 20 } });
    },
  }) : reply;
   const tool = inspectLinkRefusal ? { ...handler, async run(host, args, controls) {
     const wording = forbidLinkRepair ? { check() {}, canRepair(slot) {
       assert.equal(slot, undefined);
       return false;
     } } : controls.wording;
     try { return await handler.run(host, args, { ...controls, wording }); }
     catch (error) { inspectLinkRefusal(error); throw error; }
   } } : handler;
   const result = await runAuthoringTurn({ provider, host: { readDraft: () => ({ revisionId: null, draftVersion: 0, suiteDigest: null }),
     discover: () => ({ ...described, base, snapshot }) }, state: createAuthoringState(ids),
    context: { ...ids, current: () => true, checkpoint(state) {
      if (renewal) renewal.checkpoints.push(structuredClone(state));
      if (inspectLinkRefusal) assert.doesNotMatch(JSON.stringify(state), /"linkClaims"|"fromHook"|"toHook"/);
    } }, input: { id: 'input', text, expectedVersion: 0 },
    instructions: packet.instructions + (renewal ? ' '.repeat(renewal.padding ?? 55_000) : ''),
    tools: [clarificationTool, packet.prepareCandidateTool(scopedIsolation, entries, { base, snapshot })],
   hostTools: { prepare_candidate: tool }, discoverBeforeReply: true, maxProviderCalls: 2, requireDiagnosedRepair: true });
  if (clarify) {
    assert.equal(result.status, 'AWAITING_USER');
    assert.ok(!result.proposal);
    return { question: result.message, calls };
  }
  return { proposal: result.proposal, error: result.code, diagnostics: result.diagnostics, failure: result.rejection?.preparationCode, calls, hints,
    message: withCorrectionExplanation(result.message, result.correctionExplanation) };
}

test('a genuine missing business choice still pauses without preparing on either SDK entry path', async () => {
  for (const path of ['fixed', 'component']) {
    assert.deepEqual(await exercise(path, { clarify: true }), {
      question: 'Which labels should trigger the hold?',
      calls: [['ask_clarification', 'prepare_candidate']],
    });
  }
});

test('both SDK entry paths verify renamed linked hooks and limit a repair to one exact argument or return', async () => {
  for (const path of ['fixed', 'component']) {
    const clean = await exercise(path);
    assert.ok(clean.proposal, `${path}: ${JSON.stringify(clean)}`);
    const { bundleDigest, artifacts } = clean.proposal;
    assert.equal(clean.proposal.source.review.dependencies[0].links[0].declaration.fact, load('semantics').relationships[0].fact);
    for (const broken of ['return', 'call']) {
      const repaired = await exercise(path, { first: { broken } });
      assert.equal(repaired.proposal?.bundleDigest, bundleDigest, JSON.stringify(repaired));
      assert.deepEqual(repaired.proposal.artifacts, artifacts);
      assert.deepEqual(repaired.calls[1], ['prepare_candidate']);
      assert.match(repaired.hints[0], broken === 'return' ? /return\/record\/decision\/cel/ : /args\/lot\/cel/);
    }
    const sibling = await exercise(path, { first: { broken: 'return' }, retry: { sibling: true } });
    assert.equal(sibling.failure, 'REPAIR_CHANGED_CANDIDATE', JSON.stringify(sibling));
    const noop = await exercise(path, { first: { broken: 'return' }, retry: { broken: 'return' } });
    assert.equal(noop.failure, 'REPAIR_CHANGED_CANDIDATE', JSON.stringify(noop));
    const absent = await exercise(path, { relationships: [] });
    assert.equal(absent.failure, 'LINK_UNAVAILABLE', JSON.stringify(absent));
    assert.equal(absent.calls.length, 1);
    const independent = await exercise(path, { relationships: [], independent: true });
    assert.equal(independent.proposal?.source.review.dependencies[0].mode, 'independent', JSON.stringify(independent));
  }
});

test('oversized native replay keeps exact rejected arguments private to one renewed correction', async () => {
  for (const rewrite of [false, true]) {
    const renewal = { requests: [], checkpoints: [] };
    const result = await exercise('component', { correction: 'append', retry: rewrite ? { sibling: true } : undefined, renewal });
    assert.equal(renewal.requests.length, 2);
    assert.ok(renewal.requests[0].bytes + 80_000 > 131_072);
    const { request, items } = renewal.requests[1];
    assert.equal(items, 1);
    const { lastTool, settledFacts } = request.renewedContext;
    assert.deepEqual(settledFacts, []);
    assert.equal(lastTool.outcome, 'REJECTED');
    assert.equal(lastTool.result.remainingAttempts, 1);
    assert.match(lastTool.result.next, /Add examples after the existing ones/);
    assert.deepEqual(lastTool.arguments, renewal.original);
    assert.deepEqual(result.calls[1], ['prepare_candidate']);
    assert.equal(renewal.checkpoints.filter(({ checkpoint }) => checkpoint.phase === 'DISPATCH' && checkpoint.kind === 'provider').length, 2);
    assert.ok(renewal.checkpoints.every(state => !JSON.stringify(state).includes('renewedContext')));
    assert.deepEqual(renewal.checkpoints.at(-1).usage, { inputTokens: 20, outputTokens: 40 });
    if (rewrite) {
      assert.ok(renewal.checkpoints.some(({ checkpoint }) => checkpoint.preparationRejection?.code === 'REPAIR_CHANGED_CANDIDATE'));
      assert.equal(result.proposal.source.cases.length, 1);
    } else {
      assert.equal(result.proposal.source.cases.length, 2);
      assert.deepEqual(result.proposal.source.review.gaps, []);
      const overLimit = { requests: [], checkpoints: [], padding: 55_001 + 131_072 - renewal.requests[1].bytes };
      const blocked = await exercise('component', { correction: 'append', renewal: overLimit });
      assert.equal(blocked.error, 'CONTEXT_LIMIT');
      assert.equal(overLimit.requests.length, 1);
      assert.equal(overLimit.checkpoints.filter(({ checkpoint }) => checkpoint.phase === 'DISPATCH' && checkpoint.kind === 'provider').length, 1);
    }
  }
});

test('a same-Send fallback survives an unavailable correction but not a contradicted example', async () => {
  for (const path of ['fixed', 'component']) {
    const contradicted = await exercise(path, { correction: 'contradicted' });
    assert.equal(contradicted.failure, 'EXAMPLES_FAILED', path);
    assert.ok(contradicted.proposal === undefined, `${path}: exposed a contradicted offer`);
    assert.equal(contradicted.calls.length, 2);
    assert.match(contradicted.hints[0], /Add examples after the existing ones/);
    const laterUnavailable = await exercise(path, { correction: 'last-unavailable' });
    assert.ok(laterUnavailable.proposal === undefined, `${path}: the unavailable case hid a contradiction`);
    assert.deepEqual(laterUnavailable.diagnostics, [{ code: 'EXAMPLES_UNAVAILABLE', path: '/cases/2' }]);
    assert.equal(laterUnavailable.failure, 'EXAMPLES_UNAVAILABLE');
    assert.equal(laterUnavailable.calls.length, 2);
    for (const correction of ['unavailable', 'text', 'timeout', 'first-unavailable', 'mixed', 'malformed']) {
      const result = await exercise(path, { correction });
      assert.ok(result.proposal, `${path} ${correction}: ${JSON.stringify(result)}`);
      assert.equal(result.proposal.source.cases.length, 1);
      assert.equal(result.calls.length, 2);
      if (correction === 'text') assert.match(result.message, /^Review what this proposal[\s\S]+Assistant explanation: No more examples\.$/);
    }
    const blocked = await exercise(path, { first: { broken: 'return' }, correctionText: 'I could not correct that expression.' });
    assert.equal(blocked.proposal, undefined);
    assert.equal(blocked.failure, 'TYPE_MISMATCH');
    assert.match(blocked.message, /^A value did not match[\s\S]+Assistant explanation: I could not correct that expression\.$/);
    const long = await exercise(path, { first: { broken: 'return' }, correctionText: 'é'.repeat(1025) });
    assert.equal(long.failure, blocked.failure);
    assert.doesNotMatch(long.message, /Assistant explanation/);
  }
});

test('both SDK entry paths allow one correction of an exact declared dependency link', async () => {
  for (const path of ['fixed', 'component']) {
    const clean = await exercise(path);
    for (const link of ['wrong-index', 'wrong-step']) {
      const fixed = await exercise(path, { first: { link } });
      assert.equal(fixed.proposal?.bundleDigest, clean.proposal.bundleDigest, JSON.stringify(fixed));
      assert.deepEqual(fixed.proposal.source, clean.proposal.source);
      assert.equal(fixed.calls.length, 2);
      assert.match(fixed.hints[0], /Correct only this link.*\(0\)/);
    }
    const first = { link: 'wrong-index' };
    for (const retry of [first, { independent: true }, { sibling: true }, { link: 'reversed' }]) {
      const refused = await exercise(path, { first, retry });
      assert.equal(refused.failure, 'REPAIR_CHANGED_CANDIDATE', JSON.stringify(refused));
      assert.equal(refused.proposal, undefined);
      assert.equal(refused.calls.length, 2);
    }
    const exhausted = await exercise(path, { first, retry: { link: 'wrong-step' } });
    assert.equal(exhausted.failure, 'LINK_UNAVAILABLE', JSON.stringify(exhausted));
    assert.equal(exhausted.calls.length, 2);
    const unrelated = await exercise(path, { first: { link: 'reversed' } });
    assert.equal(unrelated.failure, 'LINK_UNAVAILABLE', JSON.stringify(unrelated));
    assert.equal(unrelated.calls.length, 1);
  }
});

test('scoped link claims stay on the immediate refusal and never guess an unknown or aggregate failure', async () => {
  const claims = [];
  const inspectLinkRefusal = error => {
    assert.equal(Object.keys(error).includes('linkClaims'), false);
    assert.doesNotMatch(JSON.stringify([error.diagnostics, error.preparationRejection]), /"fromHook"|"toHook"/);
    claims.push(error.linkClaims);
  };
  const ref = { relationship: 0, from: 'parcel.flag', to: 'parcel.status.restricted', fromHook: arrive, toHook: dispatch };
  const expected = { outcome: 0, index: 0, failed: ref, siblings: [ref] };
  const corrected = await exercise('component', { first: { link: 'wrong-step' }, inspectLinkRefusal });
  assert.ok(corrected.proposal);
  assert.equal(corrected.calls.length, 2);
  assert.deepEqual(claims.splice(0), [expected]);
  const exhausted = await exercise('component', {
    first: { link: 'wrong-step' }, retry: { link: 'other-step' }, inspectLinkRefusal,
  });
  assert.equal(exhausted.failure, 'LINK_UNAVAILABLE');
  assert.equal(exhausted.proposal, undefined);
  assert.equal(exhausted.calls.length, 2);
  assert.deepEqual(claims.splice(0), [expected, expected]);
  const wording = await exercise('component', { first: { link: 'wrong-step' }, forbidLinkRepair: true,
    inspectLinkRefusal(error) {
      assert.equal(error.stopRepair, true);
      assert.equal(error.fallback, false);
      inspectLinkRefusal(error);
    },
  });
  assert.equal(wording.failure, 'LINK_UNAVAILABLE');
  assert.equal(wording.proposal, undefined);
  assert.equal(wording.calls.length, 1);
  assert.deepEqual(claims.splice(0), [expected]);
  const unknown = await exercise('component', { first: { link: 'wrong-index' }, inspectLinkRefusal });
  assert.ok(unknown.proposal);
  assert.deepEqual(claims.splice(0), [undefined]);
  const aggregate = await exercise('component', { omitWitness: true, inspectLinkRefusal });
  assert.equal(aggregate.failure, 'LINK_UNAVAILABLE');
  assert.deepEqual(aggregate.diagnostics, [{ code: 'LINK_UNAVAILABLE', path: '/agreement/dependencies' }]);
  assert.equal(aggregate.proposal, undefined);
  assert.deepEqual(claims, [undefined]);
});

test('nested links require the declared write occurrence and cannot use ordinary invocations', () => {
  const link = { example: 'Both', from: { hook: arrive, step: 'flag' }, to: { hook: dispatch, step: null },
    declaration: { kind: 'causality', during: arrive, from: 'parcel.flag', to: dispatch } };
  const profile = { operations: [{ ...isolation.operations[0], entrypoints: [arrive, dispatch],
    nestedInvocation: { version: 1, from: arrive, capability: 'parcel.flag', to: dispatch } }, isolation.operations[1]] };
  const actions = [{ id: 'Receive', operation: 'parcels.arrive' }, { id: 'Dispatch', operation: 'parcels.dispatch' }];
  const source = { step: 'Receive', entrypoint: arrive };
  const target = { step: 'Receive', entrypoint: dispatch, nested: { from: arrive, writeStep: 'flag' } };
  const parent = { step: 'Receive', entrypoint: dispatch };
  const bundle = { bindings: { [arrive]: { host: { dcmBytes: bytes[0] },
    artifact: Buffer.from(json({ steps: [{ id: 'flag', capability: 'parcel.flag' }, { id: 'another', capability: 'parcel.flag' }] })) },
  [dispatch]: { host: { dcmBytes: bytes[1] } } } };
  const check = invocations => validInvocations(bundle, actions, invocations, profile);
  const proves = invocations => witnessesLink(linkWitness(link, profile), { actions }, invocations, profile);
  assert.ok(check([parent, source, target]));
  assert.ok(proves([parent, source, target]));
  for (const invocations of [[source], [source, parent], [source, { ...target, nested: { from: arrive, writeStep: 'another' } }]]) {
    assert.ok(check(invocations));
    assert.equal(proves(invocations), false);
  }
  for (const invocations of [[target, source], [source, target, target], [source, { ...target, step: 'Dispatch' }],
    [source, { ...target, nested: { from: arrive, writeStep: 'notCompiled' } }]]) {
    assert.equal(check(invocations), false);
  }
  assert.equal(validInvocations(bundle, actions, [source, target], isolation), false);
  assert.equal(witnessesLink({ from: arrive, to: dispatch }, { actions }, [source, target], profile), false);
});

test('both SDK entry paths use the host’s nested write witness for a declared link', async () => {
  for (const path of ['fixed', 'component']) {
    const result = await exercise(path, { nested: true });
    assert.ok(result.proposal, `${path}: ${JSON.stringify(result)}`);
    assert.equal(result.calls.length, 1);
  }
});

test('operation and event links require a used field on the named occurrence', () => {
  const data = candidate(digest('base'), 'parcels');
  const parsed = packet.readCandidate({ candidate: data }, isolation, entries).candidate;
  const link = parsed.agreement.dependencies[0].links[0];
  const semantics = load('semantics'), [fact] = semantics.relationships;
  const check = (to, step) => {
    fact.to = to;
    link.to.step = step;
    return packet.reviewDependencies(parsed, entries, semantics, isolation);
  };
  assert.equal(check('parcel.status', 'policy').witnesses.length, 1);
  const [program] = parsed.programs.slice(1);
  const source = JSON.parse(program.source);
  source.steps.push({ ...source.steps[0], id: 'unused' });
  program.source = JSON.stringify(source);
  assert.ok(check('parcel.status', 'unused').problem);
  assert.ok(check(dispatch, null).problem);
  source.return.record.decision = { cel: 'input.lot == "One" ? "DENY" : "ALLOW"' };
  program.source = JSON.stringify(source);
  assert.equal(check(dispatch, null).witnesses.length, 1);
  assert.equal(check(`${dispatch}.lot`, null).witnesses.length, 1);
  assert.ok(check(`${dispatch}.message`, null).problem);
});

test('component preflight cannot omit or substitute the exact edit source', async () => {
  const ids = { ownerId: actor, conversationId: 'component', sessionId: 'session', runId: 'component' };
  const edit = { kind: 'draft', id: 'draft' };
  const source = { ...edit, programs: [{ source: '{}' }], cases: [{ id: 'case' }], view: null, params: { hidden: ['old'] } };
  for (const next of [undefined, { ...source, programs: [] }, { ...source, cases: [] }, { ...source, params: { hidden: ['new'] } }]) {
    let omitted = false;
    const result = await runAuthoringTurn({
      provider: {
        preflight() { throw new AuthoringError('CONTEXT_LIMIT'); },
        async complete() { assert.fail('A missing or changed source reached provider dispatch.'); },
      },
      host: {
        readDraft: () => ({ revisionId: 'draft', draftVersion: 1, suiteDigest: null }),
        discover: () => ({ editSource: omitted ? next : source }),
        omitOptionalContext() { omitted = true; return true; },
      },
      state: createAuthoringState(ids), context: { ...ids, current: () => true, checkpoint() {} },
      input: { id: 'input', text: 'Revise the draft.', edit, expectedVersion: 0 },
      instructions: packet.instructions, tools: [clarificationTool], discoverBeforeReply: true,
    });
    assert.equal(result.code, 'STALE_CONTEXT');
    assert.equal(omitted, true);
  }
});

test('catalog and isolation changes abort preflight rediscovery before provider dispatch', async () => {
  const ids = { ownerId: actor, conversationId: 'component', sessionId: 'session', runId: 'component' };
  const collection = { entrypoint: 'Read', fields: { collation: 'utf16-code-unit', groups: [], sort: {}, maxPerGroup: 20 } };
  const facts = { entries, isolation: { ...isolation, collection }, snapshot: 'parcels' };
  for (const changed of [{ ...facts, entries: [] },
    { ...facts, isolation: { ...facts.isolation, operations: [] } },
    { ...facts, isolation: { ...facts.isolation, collection: { ...collection, fields: { ...collection.fields, maxPerGroup: 1 } } } },
  ]) {
    let omitted = false;
    const result = await runAuthoringTurn({
      provider: {
        preflight() { throw new AuthoringError('CONTEXT_LIMIT'); },
        async complete() { assert.fail('A changed authority reached provider dispatch.'); },
      },
      host: {
        readDraft: () => ({ revisionId: null, draftVersion: 0, suiteDigest: null }),
        discover: () => omitted ? changed : facts,
        omitOptionalContext() { omitted = true; return true; },
      },
      state: createAuthoringState(ids), context: { ...ids, current: () => true, checkpoint() {} },
      input: { id: 'input', text: 'Review dispatch.', expectedVersion: 0 },
      instructions: packet.instructions, tools: [packet.prepareCandidateTool(isolation, entries)],
    });
    assert.equal(result.code, 'STALE_CONTEXT');
    assert.equal(omitted, true);
  }
});

test('same-action links use the recorded invocation order and never pair different saves', () => {
  const native = { operations: [{ id: 'parcels.save', entrypoints: [arrive, dispatch] }] };
  const actions = ['first', 'second'].map(id => ({ id, operation: 'parcels.save' }));
  const data = candidate(digest('base'), 'parcels');
  const parsed = packet.readCandidate({ candidate: data }, isolation, entries).candidate;
  parsed.cases[0].actions = actions.slice(0, 1);
  const semantics = load('semantics');
  const [causality] = semantics.relationships;
  Object.assign(causality, { kind: 'causality', from: arrive, to: dispatch, fact: 'Dispatch follows arrival.' });
  Object.assign(parsed.agreement.dependencies[0].links[0], { from: { hook: arrive, step: null }, to: { hook: dispatch, step: null } });
  const checked = packet.reviewDependencies(parsed, entries, semantics, native);
  assert.deepEqual(checked.witnesses, [{ example: 'Both', from: arrive, to: dispatch }]);
  assert.equal(checked.dependencies[0].links[0].declaration.fact, 'Dispatch follows arrival.');
  const sequence = actions.flatMap(({ id }) => [arrive, dispatch].map(entrypoint => ({ step: id, entrypoint })));
  const proves = invocations => witnessesLink(checked.witnesses[0], { actions }, invocations, native);
  assert.equal(proves(sequence.slice(0, 2)), true);
  assert.equal(proves(sequence.slice(0, 2).reverse()), false);
  assert.equal(proves([sequence[0], sequence[3]]), false);
  assert.equal(proves([sequence[1], sequence[0], sequence[3], sequence[2]]), false);
});
