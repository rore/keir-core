// Copied into the isolated teaching host by the release verifier.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { bindModel, invokeProgram, prepareProgram } from '@keir/runtime-node';
import { prepareMiniApp } from '@keir/runtime-node/mini-app';
import { createCompiler } from '@keir/authoring/compiler';
import { compareSemantics, digest, json, readFixedModel } from '@keir/authoring/identity';
import { preparePublishedMiniApp } from '@keir/authoring/mini-app-preparation';
import { loadPreparationPacket, readPackagedPreparationPacket } from '@keir/authoring/preparation-packet';

const example = process.argv[2];
for (const name of ['react', '@types/react']) {
  assert.equal(existsSync(resolve('node_modules', name)), false, `${name} is optional`);
}
const read = name => readFileSync(resolve(example, name));
const source = read('source.json'), dcmBytes = read('dcm.json'), artifact = read('artifact.json');
const invalid = Buffer.from('{');
const definition = {
  definitionId: 'stock', dcmBytes,
  pins: { compiler: 'keir-compiler-java/0.9.0', modelRef: { digest: 'sha256:' + createHash('sha256').update(dcmBytes).digest('hex') } },
};
const compiler = createCompiler({ modelBytes: dcmBytes }, { definitionForPins: () => definition });
const expected = { artifact, diagnostics: [] };
assert.deepEqual(await compiler.compile(source), expected);
const rejected = await compiler.compile(invalid);
assert.equal(rejected.artifact, null);
assert.equal(rejected.diagnostics[0].code, 'SYNTAX_INVALID');
assert.deepEqual(await compiler.compileBatch([{ source, definition }, { source: invalid, definition }]), [expected, rejected]);
const wrongCompiler = { ...definition, pins: { ...definition.pins, compiler: 'keir-compiler-java/0.8.0' } };
await assert.rejects(compiler.compile(source, { definition: wrongCompiler, resolveTrustedDefinition: () => wrongCompiler }), { code: 'COMPILER_UNAVAILABLE' });
// Native callers can compile and admit a mini-app without an authoring packet.
const stockSource = source.toString('utf8');
const { entrypoint } = JSON.parse(stockSource);
const stockModel = readFixedModel(dcmBytes).dcmBytes;
const stockDigest = digest(stockModel);
const stockDefinition = { ...definition, dcmBytes: stockModel,
  pins: { ...definition.pins, hook: entrypoint, modelRef: { digest: stockDigest } } };
const stock = await preparePublishedMiniApp({
  programs: [{ model: stockDigest, entrypoint, source: stockSource }],
  cases: [{ id: 'restock', initial: {}, actions: [{ id: 'change', operation: 'stock.change', args: {} }],
    expected: [{ step: 'change', facts: { status: 'NO_OP' } }] }],
}, { compiler, resolveDefinition: () => stockDefinition, useHostRegistry: true, validatePlan() {}, check() {} });
assert.deepEqual(stock.artifacts[entrypoint], artifact);
assert.equal(Object.hasOwn(stock, 'preparation'), false);
assert.equal(stock.cases.length, 1);
const keyType = 'example.StockRequestKey';
const { boundModel, diagnostic } = bindModel(stockModel, {
  'stock.get': { version: '1', mode: 'real', keyType,
    invoke: () => ({ kind: 'SUCCESS', value: { available: '12' } }) },
  'stock.request': { version: '1', mode: 'real', keyType, invoke: () => assert.fail('Well-stocked items need no order') },
});
assert.equal(diagnostic, null);
const nativeStock = prepareProgram(stock.artifacts[entrypoint], boundModel);
assert.equal(nativeStock.diagnostic, null);
const stocked = await invokeProgram(nativeStock.prepared, { itemId: 'sample' }, {
  bindings: { actorId: 'stock-keeper' }, requestKey: 'stock-check', event: { id: 'stock-check', source: 'sample' },
  deadline: { clock: { nowMs: () => 0 }, expiresAtMs: 1000 },
});
assert.equal(stocked.classification, 'COMPLETED');
assert.deepEqual(stocked.result, { status: 'NO_OP', ordered: '0' });
assert.deepEqual(stocked.effects, []);

const semantics = { version: 3, compatibleWith: [0, 2], incompatibleWith: [1] };
const savedVersions = [3, 2, 1, 4, undefined, null];
const decisions = savedVersions.map(saved => compareSemantics(saved, semantics));
assert.deepEqual(decisions, ['SAME', 'COMPATIBLE', 'INCOMPATIBLE', 'UNKNOWN', 'COMPATIBLE', 'COMPATIBLE']);
assert.equal(compareSemantics(undefined, { ...semantics, compatibleWith: [2] }), 'UNKNOWN');
for (const document of [
  undefined, { version: 3 }, { ...semantics, version: 0 }, { ...semantics, version: Infinity },
  { ...semantics, compatibleWith: '10' }, { ...semantics, compatibleWith: [1] },
  { ...semantics, incompatibleWith: [1, 1] }, { ...semantics, compatibleWith: [3] },
  { ...semantics, compatibleWith: [-1] }, { ...semantics, compatibleWith: ['2'] },
  { ...semantics, compatibleWith: new Array(1) }, { ...semantics, compatibleWith: Array(257).fill(0) },
]) assert.equal(compareSemantics(3, document), 'UNKNOWN');
for (const saved of ['3', -1, 1.5, Infinity]) assert.equal(compareSemantics(saved, semantics), 'UNKNOWN');
assert.ok(await loadPreparationPacket(await readPackagedPreparationPacket()));

async function lifecycle(storage, db) {
  const hook = 'BeforeRequest', domain = { id: 'example.request', version: '1' };
  const fields = values => ({ kind: 'record', fields: values });
  const dcm = { format: 'keir-dcm/6', domain, hostKey: { source: 'requestKey', type: 'example.RequestKey' },
    types: {
      EventId: { kind: 'nominal', base: 'String' }, ScopeId: { kind: 'nominal', base: 'String' },
      Decision: { kind: 'enum', values: ['ALLOW', 'DENY'] },
      Input: fields({ restricted: 'Boolean' }), Result: fields({ decision: 'Decision' }),
    },
    capabilities: {},
    entrypoints: { [hook]: { trigger: 'REQUEST', placement: 'BEFORE_COMMIT', input: 'Input', output: 'Result', effectGrant: 0,
      event: { idType: 'EventId', sourceType: 'ScopeId' },
      consumer: { id: 'example.request.decision', kind: 'DECISION', version: '1' } } },
  };
  const bytes = Buffer.from(json(dcm));
  const model = { digest: 'sha256:' + createHash('sha256').update(bytes).digest('hex'), domainId: domain.id, domainVersion: domain.version };
  const pins = { definitionId: 'request', hook, compiler: 'keir-compiler-java/0.9.0', modelDigest: model.digest, modelRef: model };
  const { format, capabilities, entrypoints, types } = dcm;
  const record = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  let catalogVersion = 'initial', semanticsVersion = 1, compatibleWith = [], incompatibleWith = [], domains = [domain];
  let label = 'Before a request', isolationDescription = 'Try a request without saving.';
  let omitEvent = false, catalogStatus = 'COMPLETE';
  let allowDispatch = false, changeOnComplete = false, flipObservation = false, providerUnavailable = false, calls = 0, interruptAt;
  const bound = bindModel(bytes, {});
  assert.ok(bound.boundModel, JSON.stringify(bound.diagnostic));
  const host = {
    id: 'example.request',
    discover: () => ({ snapshot: catalogVersion, status: catalogStatus, entries: [{ model, format, domain, capabilities, entrypoints, types }] }),
    semantics: () => ({
      format: 'keir-host-semantics/1', version: semanticsVersion, compatibleWith, incompatibleWith, domains,
      events: omitEvent ? {} : { [hook]: { label, when: 'Before saving.', startedBy: 'A request.',
        input: 'Whether the request is restricted.', result: 'DENY blocks creation.', failure: 'Creation stops.' } },
      operations: {}, fields: { [`${hook}.restricted`]: { label: 'restricted request', values: { true: 'restricted', false: 'unrestricted' } } },
      relationships: [], limits: [],
    }),
    isolation: () => ({ initial: record({}), operations: [{ id: 'request.submit', description: isolationDescription,
      entrypoints: [hook], input: record({ restricted: { type: 'boolean' } }), observation: record({ decision: { enum: ['ALLOW', 'DENY'] } }) }] }),
    resolveDefinition: () => ({ dcmBytes: bytes, pins, definitionId: pins.definitionId }),
    async observeCase({ actor, target, initial, actions, caseDigest, manifestBytes, artifacts }) {
      assert.equal(actor, 'example');
      assert.equal(target, host.id);
      assert.deepEqual(initial, {});
      const bundle = prepareMiniApp(manifestBytes, artifacts, { [hook]: bound.boundModel });
      const rows = [], invocations = [];
      for (const action of actions) {
        const outcome = await invokeProgram(bundle.hooks[hook], action.args, {
          bindings: {}, requestKey: {}, event: { id: action.id, source: 'example' },
          deadline: { clock: { nowMs: () => Date.now() }, expiresAtMs: Date.now() + 1000 },
        });
        assert.equal(outcome.classification, 'COMPLETED');
        const facts = flipObservation ? { decision: outcome.result.decision === 'ALLOW' ? 'DENY' : 'ALLOW' } : outcome.result;
        rows.push({ step: action.id, state: 'KNOWN', facts });
        invocations.push({ step: action.id, entrypoint: hook });
      }
      return { caseDigest, bundleDigest: bundle.bundleDigest, rows, invocations };
    },
  };
  const text = message => ({ calls: [], text: message, usage: { inputTokens: 2, outputTokens: 1 } });
  const provider = { async complete(request) {
    calls++;
    if (providerUnavailable) throw new Error('Provider stopped');
    assert.match(request.instructions, /Keir/);
    if (request.toolResult) return text('The first checked offer is available.');
    const { currentContext, currentUserMessage } = JSON.parse(request.input);
    const { base, snapshot, unsavedProposal, editSource } = currentContext;
    if (currentUserMessage === 'Can you refuse restricted requests?') {
      assert.match(request.instructions, /A question asking you to set up behavior is a request/);
      assert.match(request.instructions, /An undeclared guarantee is unknown/);
      assert.doesNotMatch(request.instructions, /A question gets an answer without a proposal/);
      assert.equal(currentContext.status, 'PARTIAL');
      assert.deepEqual(currentContext.entries, []);
      assert.equal(snapshot, catalogVersion);
      return text('This setup does not say whether I can refuse a request.');
    }
    if (currentUserMessage === 'Explain the offer') {
      assert.equal(unsavedProposal.cases[0].id, 'Restricted');
      assert.equal(unsavedProposal.programs[0].entrypoint, hook);
      assert.equal(currentContext.prior, undefined);
      return text('Restricted requests are refused.');
    }
    const reject = currentUserMessage === 'Refuse ordinary requests instead' ? 'ordinary' : 'restricted';
    const cases = [['Restricted', true, reject === 'restricted' ? 'DENY' : 'ALLOW'], ['Ordinary', false, reject === 'ordinary' ? 'DENY' : 'ALLOW']].map(([id, restricted, decision]) => ({
      id, initial: {}, actions: [{ id: 'Submit', operation: 'request.submit', args: { restricted }, facts: { decision } }],
    }));
    return { ...text(''), calls: [{ id: 'prepare', name: 'prepare_candidate', arguments: {
      ...(editSource && { change: { kind: editSource.kind, id: editSource.id, quote: currentUserMessage,
        change: currentUserMessage, changeDefaults: false } }), candidate: {
      base, snapshot, agreement: {
        outcomes: [currentUserMessage === 'Refuse ordinary requests instead' ? 'Refuse ordinary requests.' : 'Refuse restricted requests.'],
        exclusions: ['Do not save in a check.'],
      },
      programs: [{ model: model.digest, entrypoint: hook, domain, name: 'restricted-requests',
         steps: [{ id: 'restricted', let: { cel: 'input.restricted' } }],
         return: [{ name: 'decision', value: { cel: reject === 'restricted' ? 'restricted ? "DENY" : "ALLOW"' : 'restricted ? "ALLOW" : "DENY"' } }] }],
      cases,
    } } }] };
  } };
  const checkpoints = [];
  const rows = [];
  const backend = storage === 'sqlite' ? sqliteStore(db) : {
    async read() { return structuredClone(rows.at(-1)); },
    async receipt(id) { return structuredClone(rows.findLast(row => row.operationId === id)); },
    async append(next, verify) {
      await verify();
      if (next.version !== rows.length + 1) return false;
      rows.push(structuredClone(next));
      return true;
    },
  };
  let legacyAlias = false;
  const store = { ...backend, async read() {
    const state = await backend.read();
    if (legacyAlias && state?.draft?.revisionId === state?.active?.revisionId && state?.active)
      state.draft = state.active;
    return state;
  }, async append(next, verify) {
    if (interruptAt && (next.phase.phase ?? next.phase.status) === interruptAt) return false;
    if (changeOnComplete && next.phase === 'COMPLETE') {
      assert.ok(next.proposal, 'The catalog changes after the offer is ready to save.');
      catalogVersion = 'changed-during-append';
    }
    const written = await backend.append(next, verify);
    if (written) checkpoints.push(next.phase);
    return written;
  } };
  const authoring = createAuthoring({ host, provider, store, beforeDispatch: () => allowDispatch });
  const session = { actor: 'example', sessionId: 'browser', authorize() {} };
  let state = await authoring.read(session), operation = 0;
  const command = (action, text, options) => ({
    action, version: state.version, operationId: `op-${++operation}`, text, ...options,
  });
  const act = async (action, text, options) => state = await authoring.command(session, command(action, text, options));
  assert.equal(state.selection.status, 'NOT_SET_UP');
  const denied = command('send', 'Refuse restricted requests');
  await assert.rejects(authoring.command(session, denied), /DISPATCH_DENIED/);
  assert.equal(calls, 0);
  assert.deepEqual(checkpoints, [{ phase: 'ADMIT' }]);
  state = await authoring.command(session, denied);
  assert.deepEqual(state.replay, { status: 'INTERRUPTED' });
  assert.equal(calls, 0);
  allowDispatch = true;
  await act('disable');
  changeOnComplete = true;
  await assert.rejects(act('send', 'Refuse restricted requests'), /STALE_CONTEXT/);
  state = await authoring.read(session);
  assert.equal(state.proposal, undefined);
  assert.equal(state.messages.at(-1).role, 'user');
  changeOnComplete = false;
  catalogVersion = 'initial';
  await act('send', 'Refuse ordinary requests instead');
  assert.ok(state.proposal);
  assert.equal(state.proposal.comparison, undefined, 'The first proposal has no edit baseline.');
  assert.deepEqual(checkpoints.find(item => item?.usage).usage, { inputTokens: 2, outputTokens: 1 });
  await act('send', 'Explain the offer');
  assert.ok(state.proposal, 'An explanation must leave the pending offer available.');
  const firstOffer = state.proposal;
  providerUnavailable = true;
  await assert.rejects(act('send', 'This request stops before verification'));
  providerUnavailable = false;
  state = await authoring.read(session);
  assert.deepEqual(state.proposal, firstOffer);
  assert.ok((await createAuthoring({ host, provider, store }).read(session)).proposal);
  assert.equal((await authoring.read({ ...session, sessionId: 'other' })).proposal, undefined);
  flipObservation = true;
  await assert.rejects(act('send', 'Refuse restricted requests', { edit: { kind: 'proposal', id: firstOffer.id } }), /SHARED_OFFER_INVALID/);
  flipObservation = false;
  state = await authoring.read(session);
  assert.deepEqual(state.proposal, firstOffer, 'A failed replacement preserves the earlier valid offer.');
  assert.match(state.messages.at(-1).text, /No draft was saved/);
  await act('send', 'Refuse restricted requests', { edit: { kind: 'proposal', id: firstOffer.id } });
  assert.deepEqual(state.proposal.comparison, { kind: 'proposal', id: firstOffer.id,
    source: { rules: firstOffer.source.review.rules } });
  catalogVersion = 'stale-offer';
  await assert.rejects(act('confirm'), /STALE_CONTEXT/);
  catalogVersion = 'initial';
  const confirm = command('confirm');
  const interrupted = createAuthoring({ host, provider, store: { ...store, async append(next, verify) {
    if (next.phase === 'COMPLETE') return false;
    return store.append(next, verify);
  } } });
  await assert.rejects(interrupted.command(session, confirm), /STALE_CONTEXT/);
  state = await authoring.command(session, confirm);
  assert.deepEqual(state.replay, { status: 'SAVED_UNCHECKED', revisionId: state.draft.revisionId });
  assert.equal(state.draft.evidence, undefined);
  assert.equal(Object.hasOwn((await backend.read()).draft, 'baseline'), false);
  await act('check');
  const { revisionId, evidence, bundleDigest } = state.draft;
  assert.equal(evidence.passed, true);
  assert.equal(evidence.eligible, true);
  assert.equal(await authoring.selected(), null);
  await assert.rejects(act('activate'), /STALE_CONTEXT/);
  await act('approve');
  assert.equal(await authoring.selected(), null);
  catalogVersion = 'new';
  await assert.rejects(act('activate'), /STALE_CONTEXT/);
  catalogVersion = 'initial';
  const activate = command('activate');
  state = await authoring.command(session, activate);
  const replay = await authoring.command(session, activate);
  assert.deepEqual(replay.replay, { status: 'COMPLETE' });
  assert.equal(replay.version, state.version);
  const racingReplay = createAuthoring({ host, provider, store: { ...store, async receipt(id) {
    return { ...await store.receipt(id), phase: { phase: 'ADMIT' } };
  } } });
  assert.deepEqual((await racingReplay.command(session, activate)).replay, { status: 'COMPLETE' });
  const selected = await authoring.selected();
  assert.deepEqual([selected.revisionId, selected.evidenceId, selected.bundleDigest], [revisionId, evidence.id, bundleDigest]);
  const approvedSelection = (await backend.read()).active;
  legacyAlias = true;
  await act('check');
  legacyAlias = false;
  assert.equal(state.draft.approved, false, storage);
  assert.equal(state.active.approved, true, storage);
  assert.deepEqual((await backend.read()).active, approvedSelection);
  const reopened = createAuthoring({ host, provider, store });
  assert.deepEqual(await reopened.selected(), selected);
  const boundary = approvedSelection.source.cases[0];
  const native = await host.observeCase({
    actor: session.actor, target: host.id, initial: boundary.initial, actions: boundary.actions, ...selected,
  });
  assert.equal(native.rows[0].facts.decision, 'DENY');
  await act('approve');
  assert.deepEqual((await backend.read()).active, approvedSelection);
  label = 'Before saving a request';
  assert.deepEqual(await reopened.selected(), selected);
  assert.equal((await authoring.read(session)).draft.current, false);
  await assert.rejects(act('activate'), /STALE_CONTEXT/);
  semanticsVersion = 2;
  compatibleWith = [1];
  assert.equal((await authoring.read(session)).selection.status, 'LIVE');
  assert.deepEqual(await reopened.selected(), selected);
  // A description of another domain says nothing about this rule, whatever versions it names.
  domains = [{ id: 'other.domain', version: '1' }];
  for (const [version, compatible] of [[2, [1]], [1, []]]) {
    semanticsVersion = version;
    compatibleWith = compatible;
    assert.equal((await reopened.read(session)).selection.status, 'BLOCKED');
    await assert.rejects(reopened.selected(), /STALE_CONTEXT/);
  }
  domains = [domain];
  semanticsVersion = 2;
  compatibleWith = [];
  await assert.rejects(reopened.selected(), /STALE_CONTEXT/);
  assert.equal((await authoring.read(session)).selection.status, 'BLOCKED');
  incompatibleWith = [1];
  await assert.rejects(reopened.selected(), /STALE_CONTEXT/);
  incompatibleWith = [];
  semanticsVersion = 1;
  catalogVersion = 'other catalog';
  await assert.rejects(reopened.selected(), /STALE_CONTEXT/);
  catalogVersion = 'initial';
  isolationDescription = 'Try a different isolated operation.';
  await assert.rejects(reopened.selected(), /STALE_CONTEXT/);
  isolationDescription = 'Try a request without saving.';
  label = 'Before a request';
  await assert.rejects(authoring.command(session, { action: 'disable', operationId: 'old', version: state.version - 1 }), /STALE_CONTEXT/);
  // Changes to saved evidence refuse selection; disabling still works.
  const original = await backend.read();
  const checkpoint = structuredClone(original);
  checkpoint.active.evidence.id = 'wrong';
  const replaceLatest = value => {
    if (storage === 'sqlite') db.prepare('UPDATE authoring SET state=? WHERE version=?').run(JSON.stringify(value), state.version);
    else rows[rows.length - 1] = value;
  };
  replaceLatest(checkpoint);
  await assert.rejects(authoring.selected(), /STALE_CONTEXT/);
  assert.equal((await authoring.read(session)).selection.status, 'BLOCKED');
  replaceLatest(original);
  // Later instructions and checks do not turn off a rule that was approved with earlier ones.
  const earlier = structuredClone(original), { active: kept } = earlier;
  kept.source.preparation = digest('earlier instructions');
  kept.sourceDigest = kept.evidence.sourceDigest = digest(json(kept.source));
  kept.approval.digest = digest(json({ evidence: kept.evidence, source: kept.source, snapshot: kept.snapshot, execution: kept.execution }));
  replaceLatest(earlier);
  assert.deepEqual(await authoring.selected(), selected);
  replaceLatest(original);
  const pending = command('send', 'Refuse restricted requests');
  interruptAt = 'RESULT';
  await assert.rejects(authoring.command(session, pending));
  interruptAt = undefined;
  const callsAfterDispatch = calls;
  state = await authoring.command(session, pending);
  assert.deepEqual(state.replay, { status: 'INTERRUPTED' });
  assert.equal(calls, callsAfterDispatch);
  await act('send', 'Refuse ordinary requests instead');
  assert.ok(state.proposal);
  assert.deepEqual(state.proposal.comparison, { kind: 'draft', id: state.draft.revisionId,
    source: { rules: state.draft.source.review.rules } });
  assert.deepEqual(state.proposal.source.agreement.outcomes, ['Refuse ordinary requests.']);
  // A proposal that nobody confirmed yet is not offered after they change.
  const offered = await backend.read(), outdated = structuredClone(offered);
  outdated.proposal.source.preparation = digest('earlier instructions');
  outdated.proposal.sourceDigest = digest(json(outdated.proposal.source));
  replaceLatest(outdated);
  assert.equal((await authoring.read(session)).proposal, undefined);
  await assert.rejects(authoring.command(session, command('confirm')), /STALE_CONTEXT/);
  replaceLatest(offered);
  flipObservation = true;
  await act('confirm');
  flipObservation = false;
  assert.equal(state.draft.evidence.passed, false);
  await assert.rejects(act('approve'), /STALE_CONTEXT/);
  assert.deepEqual(await reopened.selected(), selected);
  await act('check');
  const draftRule = state.draft, liveRule = state.active;
  assert.notEqual(draftRule.revisionId, liveRule.revisionId);
  assert.notDeepEqual(draftRule.source.review.rules, liveRule.source.review.rules);
  const editLive = command('send', 'Refuse ordinary requests instead', { edit: { kind: 'live', id: liveRule.revisionId } });
  state = await authoring.command(session, editLive);
  assert.deepEqual(state.proposal.comparison, { kind: 'live', id: liveRule.revisionId,
    source: { rules: liveRule.source.review.rules } });
  const proposal = state.proposal;
  await act('send', 'Refuse restricted requests', { edit: { kind: 'proposal', id: proposal.id } });
  assert.deepEqual(state.proposal.comparison, { kind: 'proposal', id: proposal.id, source: { rules: proposal.source.review.rules } });
  const replacement = state.proposal;
  await act('send', 'Refuse ordinary requests instead', { edit: { kind: 'proposal', id: replacement.id } });
  assert.deepEqual(state.proposal.comparison, { kind: 'proposal', id: replacement.id,
    source: { rules: replacement.source.review.rules } });
  assert.deepEqual((await reopened.read(session)).proposal, state.proposal);
  assert.deepEqual((await reopened.command(session, editLive)).proposal, state.proposal);
  assert.equal((await reopened.read({ ...session, actor: 'other' })).proposal, undefined);
  assert.equal((await reopened.read({ ...session, sessionId: 'other' })).proposal, undefined);
  catalogVersion = 'stale-comparison';
  assert.equal((await reopened.read(session)).proposal, undefined);
  catalogVersion = 'initial';
  const currentOffer = await backend.read(), legacyOffer = structuredClone(currentOffer);
  delete legacyOffer.proposal.baseline;
  replaceLatest(legacyOffer);
  assert.equal((await reopened.read(session)).proposal.id, state.proposal.id);
  assert.equal((await reopened.read(session)).proposal.comparison, undefined);
  legacyOffer.proposal.baseline = { kind: 'unknown', id: 'old' };
  replaceLatest(legacyOffer);
  assert.equal((await reopened.read(session)).proposal.comparison, undefined);
  const staleDecision = structuredClone(currentOffer);
  staleDecision.draft.revisionId = 'changed-draft';
  replaceLatest(staleDecision);
  assert.equal((await reopened.read(session)).proposal, undefined);
  replaceLatest(currentOffer);
  await act('send', 'Refuse restricted requests', { edit: { kind: 'draft', id: draftRule.revisionId, replaceOfferId: state.proposal.id } });
  assert.deepEqual(state.proposal.comparison, { kind: 'draft', id: draftRule.revisionId,
    source: { rules: draftRule.source.review.rules } });
  await act('approve');
  assert.equal(state.proposal, undefined);
  assert.deepEqual(await reopened.selected(), selected);
  await act('activate');
  assert.notEqual((await reopened.selected()).revisionId, selected.revisionId);
  catalogVersion = null;
  assert.equal((await authoring.read(session)).selection.status, 'BLOCKED');
  const disable = command('disable');
  assert.equal((await authoring.command(session, disable)).selection.status, 'OFF');
  assert.deepEqual((await authoring.command(session, disable)).replay, { status: 'COMPLETE' });
  catalogVersion = 'initial';
  assert.equal(await authoring.selected(), null);
  state = await authoring.read(session);
  omitEvent = true;
  for (const status of ['COMPLETE', 'PARTIAL']) {
    catalogStatus = status;
    await act('send', 'Can you refuse restricted requests?');
    assert.equal(state.proposal, undefined);
  }
  omitEvent = false;
  catalogStatus = 'COMPLETE';
  // The scripted provider deliberately misreads this request and supplies
  // examples for the opposite rule. Passing examples cannot establish intent.
  await act('send', 'Refuse ordinary requests and allow restricted requests.');
  assert.deepEqual(state.proposal.source.agreement.outcomes, ['Refuse restricted requests.']);
  assert.equal(state.proposal.source.review.rules[0].refuses.when, 'restricted');
  await act('confirm');
  assert.equal(state.draft.evidence.passed, true);
  assert.equal(state.draft.approved, false);
  assert.equal(state.active, null);
}

for (const storage of ['sqlite', 'clone']) {
  const db = new DatabaseSync(':memory:');
  try {
    await lifecycle(storage, db);
  } finally {
    db.close();
  }
}
