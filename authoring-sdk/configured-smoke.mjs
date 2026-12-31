// Run from a consumer of the installed configured SDK and runtime.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { createCompiler } from '@keir/authoring/compiler';
import { digest, json } from '@keir/authoring/identity';
import { clarificationTool, createAuthoringState, runAuthoringTurn } from '@keir/authoring/keir-authoring-agent';
import { displayedCandidateEdit, miniAppAuthoringHandler } from '@keir/authoring/mini-app-authoring';
import { CONFIGURED_REVIEW_PACKET_PIN, SHARED_PACKET_PIN, SHARED_V8_PACKET_PIN, loadPreparationPacket, readPackagedPreparationPacket } from '@keir/authoring/preparation-packet';
import { observe, readBundle, verifyProposal } from '@keir/authoring/verification';
import { bindModel, invokeProgram } from '@keir/runtime-node';
import { prepareMiniApp } from '@keir/runtime-node/mini-app';

const domain = { id: 'example.configured-review', version: '1' };
const entrypoint = 'Review';
const defaults = { excluded: ['someday'], other: [] };
const empty = { ...defaults, excluded: [] };
const dcm = {
  format: 'keir-dcm/5', domain, hostKey: { source: 'requestKey', type: 'example.Request' },
  params: 'Settings', capabilities: {},
  types: {
    ItemId: { kind: 'nominal', base: 'String' },
    ProjectId: { kind: 'nominal', base: 'String' },
    ProjectIds: { kind: 'list', element: 'ProjectId', maxItems: 8 },
    Settings: { kind: 'record', fields: { excluded: 'ProjectIds', other: 'ProjectIds' } },
    Input: { kind: 'record', fields: { project: 'ProjectId', available: 'Boolean' } },
    Output: { kind: 'record', fields: { shown: 'Boolean', reason: 'String' } },
  },
  entrypoints: { [entrypoint]: { trigger: 'REQUEST', placement: 'ON_READ', input: 'Input', output: 'Output', effectGrant: 0,
    event: { idType: 'ItemId', sourceType: 'ItemId' }, consumer: { id: 'example.review', kind: 'EVALUATION', version: '1' } } },
};
const dcmBytes = Buffer.from(json(dcm));
const model = { digest: digest(dcmBytes), domainId: domain.id, domainVersion: domain.version };
const definition = { definitionId: 'review', dcmBytes, pins: { hook: entrypoint, modelRef: model, compiler: 'keir-compiler-java/0.7.0' } };
const { boundModel } = bindModel(dcmBytes, {});
assert.ok(boundModel);
const schema = properties => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const isolation = { initial: schema({}), operations: [{ id: 'review.item', entrypoints: [entrypoint],
  input: schema({ project: { type: 'string' }, available: { type: 'boolean' } }),
  observation: schema({ shown: { type: 'boolean' }, reason: { type: 'string' } }) }] };
const semantics = {
  format: 'keir-host-semantics/1', version: 1, compatibleWith: [], incompatibleWith: [], domains: [domain],
  events: { Review: { label: 'Review an item', when: 'On read.', startedBy: 'Reading.', input: 'One project.',
    result: 'Whether the item is shown.', failure: 'No result is available.' } },
  operations: {}, limits: [], relationships: [],
  fields: {
    'Review.project': { label: 'item’s project' },
    'Review.available': { label: 'availability', values: { true: 'the item is available', false: 'the item is unavailable' } },
    'Review.shown': { label: 'shown' },
    'Review.reason': { label: 'reason' },
    'Review.params.excluded': { label: 'excluded projects' },
    'Review.params.other': { label: 'other projects' },
  },
};
let useOldValues = false, omitWitness = false, observations = 0;
const host = {
  id: domain.id,
  discover: () => ({ status: 'COMPLETE', snapshot: 'fixture', entries: [{
    model, format: dcm.format, domain, params: dcm.params, entrypoints: dcm.entrypoints, capabilities: dcm.capabilities, types: dcm.types,
  }] }),
  semantics: () => semantics,
  isolation: () => isolation,
  resolveDefinition: () => definition,
  async observeCase({ actions, caseDigest, manifestBytes, artifacts, params, ...request }) {
    observations++;
    assert.ok(!Object.hasOwn(request, 'configDigest'));
    const bundle = prepareMiniApp(manifestBytes, artifacts, { [entrypoint]: boundModel }, useOldValues ? defaults : params);
    const rows = [], invocations = [];
    for (const { id, args } of actions) {
      const outcome = await invokeProgram(bundle.hooks[entrypoint], args, { event: { id, source: 'sample' }, requestKey: {},
        bindings: {}, deadline: { clock: { nowMs: () => 0 }, expiresAtMs: 1000 } });
      assert.equal(outcome.classification, 'COMPLETED');
      assert.deepEqual(outcome.effects, []);
      invocations.push({ step: id, entrypoint, ...(!omitWitness && { configDigest: outcome.configDigest }) });
      rows.push({ step: id, state: 'KNOWN', facts: outcome.result });
    }
    return { bundleDigest: bundle.bundleDigest, caseDigest, invocations, rows };
  },
};
const originalReason = 'Review availability.';
const revisedReason = 'Review what is ready.';
const wordingEdit = 'Change only the wording of the reason.';
const wording = { hook: entrypoint, returnField: 'reason', expectedField: 'reason' };
function example(id, project, shown, reason, available = true) {
  return { id, initial: {}, actions: [{ id: 'Read', operation: 'review.item', args: { project, available }, facts: { shown, reason } }] };
}
function hideAnotherProject({ candidate }) {
  const steps = candidate.programs[0].steps;
  steps[1].let.cel += ' && input.project != unrequestedProject';
  steps.unshift({ id: 'unrequestedProject', let: { type: 'ProjectId', literal: 'someday' } });
  candidate.cases[1].actions[0].facts.shown = false;
}
let omitExample, correction, expectedScope, compilationDefaults = defaults, inline = false, repairEdit, originalArgs, probe, providerCalls = 0;
const capturedScopes = [];
const provider = {
  async complete({ input, instructions, tools, toolResult }) {
    providerCalls++;
    const scopeInstruction = instructions.split('\n').find(line => line.startsWith('This Send permits only the specified wording edit:'));
    if (probe === 'capture') capturedScopes.push(scopeInstruction);
    else if (expectedScope) assert.ok(scopeInstruction?.includes(JSON.stringify(expectedScope)));
    else assert.equal(scopeInstruction, undefined);
    if (toolResult) {
      assert.match(instructions, /Never copy resolved settings into program defaults/);
      correction = JSON.parse(toolResult.output);
      if (!repairEdit) return { text: '', calls: [], usage: { inputTokens: 0, outputTokens: 0 } };
      assert.equal(correction.remainingAttempts, 1);
      assert.match(correction.next, /Change only that CEL expression/);
      const args = structuredClone(originalArgs);
      args.candidate.programs[0].return[1].value.cel = JSON.stringify(revisedReason);
      if (repairEdit === 'claim') args.change.change = 'A different request.';
      if (repairEdit === 'sibling') args.candidate.cases[1].actions[0].facts.shown = false;
      if (repairEdit === 'coherent') hideAnotherProject(args);
      return { text: '', usage: { inputTokens: 0, outputTokens: 0 },
        calls: [{ id: 'repair', name: 'prepare_candidate', arguments: args }] };
    }
    const { currentContext: { base, snapshot, editSource } } = JSON.parse(input);
    const changeFields = tools.find(tool => tool.name === 'prepare_candidate').parameters.properties.change?.properties;
    if (editSource) {
      assert.match(instructions, /Copy the declared defaults from each selected program unless the person explicitly asks to change the defaults/);
      assert.deepEqual(JSON.parse(editSource.programs[0].source).params.defaults, defaults);
      assert.deepEqual(changeFields.kind.enum, [editSource.kind]);
      assert.deepEqual(changeFields.id.enum, [editSource.id]);
    } else assert.doesNotMatch(instructions, /Never copy resolved settings into program defaults/);
    const excluded = editSource?.params.excluded ?? defaults.excluded;
    const reason = editSource ? revisedReason : originalReason;
    const args = { ...(editSource && { change: { kind: editSource.kind, id: editSource.id, quote: wordingEdit,
      change: 'Replace the reason.', changeDefaults: false } }), candidate: {
        base, snapshot, view: null, agreement: { outcomes: ['Hide items in excluded projects.'], exclusions: [] },
        programs: [{ model: model.digest, entrypoint, domain, name: 'review', params: { type: dcm.params, defaults: json(compilationDefaults) },
          steps: inline ? [{ id: 'visible', let: { cel: 'input.available && !(input.project in params.excluded)' } }]
            : [{ id: 'excluded', let: { cel: 'input.project in params.excluded' } },
              { id: 'visible', let: { cel: 'input.available && !excluded' } }],
          return: [{ name: 'shown', value: { cel: 'visible' } }, { name: 'reason', value: repairEdit
            ? { cel: 'input.missingReason' } : { literal: reason } }] }],
        cases: [example('Ordinary', 'work', !excluded.includes('work'), reason),
          example('Excluded', 'someday', !excluded.includes('someday'), reason),
          example('Unavailable', 'work', false, reason, false)].filter(item => item.id !== omitExample),
    } };
    if (probe === 'wrongExpectation') args.candidate.cases[1].actions[0].facts.shown = false;
    if (['coherent', 'override', 'capture'].includes(probe)) hideAnotherProject(args);
    if (probe === 'override') args.change.changeDefaults = true;
    if (probe === 'scope') args.change.wording = { ...wording, expectedField: 'shown' };
    if (probe === 'logic') args.candidate.programs[0].return[1].value = { cel: `${JSON.stringify(reason)} + ""` };
    originalArgs = args;
    return { text: '', usage: { inputTokens: 1, outputTokens: 1 }, calls: [{ id: 'prepare', name: 'prepare_candidate', arguments: args }] };
  },
};
const store = sqliteStore(new DatabaseSync(':memory:'));
let staleWitness;
const fixed = { id: host.id, models: [dcmBytes], semantics, isolation, observeCase: host.observeCase };
const authoring = createAuthoring({ host: fixed, provider, store: {
  ...store,
  read() {
    const snapshot = store.read();
    if (staleWitness) snapshot.draft.evidence.cases[0].invocations[0].configDigest = staleWitness;
    return snapshot;
  },
} });
const session = { actor: 'example', sessionId: 'fixture', authorize() {} };
const componentIds = { ownerId: session.actor, sessionId: session.sessionId, conversationId: 'fixture', runId: 'component-edit' };
let state = await authoring.read(session);
async function command(action, operationId = action) {
  state = await authoring.command(session, { action, version: state.version, operationId,
    ...(action === 'send' && { text: 'Hide items in Someday.' }) });
}
await command('send');
await command('confirm');
const alternate = readBundle({ ...state.draft.source, artifacts: store.read().draft.artifacts, params: empty }, host.resolveDefinition);
staleWitness = alternate.configDigest;
await assert.rejects(command('approve', 'approve-stale-witness'), { code: 'STALE_CONTEXT' });
staleWitness = undefined;
assert.equal((await authoring.read(session)).draft.approved, false);
await command('approve');
await command('activate');
const selected = await authoring.selected();
assert.deepEqual(selected.params, defaults);
assert.deepEqual(await createAuthoring({ host: fixed, provider, store }).selected(), selected);
assert.equal(state.active.source.preparation, CONFIGURED_REVIEW_PACKET_PIN);
assert.equal(state.active.evidence.configDigest, selected.configDigest);

const source = { ...state.active.source, artifacts: selected.artifacts };
const live = readBundle(source, host.resolveDefinition);
const draft = alternate;
assert.equal(live.bundleDigest, draft.bundleDigest);
assert.notEqual(live.configDigest, draft.configDigest);
assert.deepEqual(live.bindings[entrypoint].artifact, draft.bindings[entrypoint].artifact);
const retainedSettings = readBundle({ ...source, preparation: 'sha256:d570d49e3f6909574f602a5f771d4989c68d354788ed154a751f8d6fc92565ac' }, host.resolveDefinition);
assert.equal(retainedSettings.bundleDigest, live.bundleDigest);
assert.equal(retainedSettings.configDigest, live.configDigest);
assert.deepEqual(readBundle({ ...source, preparation: SHARED_V8_PACKET_PIN }, host.resolveDefinition), live);
assert.deepEqual(readBundle({ ...source, preparation: SHARED_PACKET_PIN }, host.resolveDefinition), live);
assert.throws(() => readBundle({ ...source, params: undefined }, host.resolveDefinition), { code: 'SETTINGS_INVALID' });
const options = { host, isolation, actor: session.actor, target: host.id };
const [ordinary, someday] = source.cases;
assert.equal((await observe(live, ordinary, options)).outcome.status, 'PASS');
assert.equal((await observe(live, someday, options)).outcome.status, 'PASS');
assert.equal((await observe(draft, someday, options)).outcome.status, 'FAIL');
const independentlyChanged = { ...someday, expected: [{ step: 'Read', facts: { shown: true, reason: originalReason } }] };
assert.equal((await observe(draft, independentlyChanged, options)).outcome.status, 'PASS');
useOldValues = true;
await assert.rejects(observe(draft, ordinary, options), { code: 'INVALID_INVOCATION_EVIDENCE' });
console.log('Configured authoring pins checked values. Empty exclusions reveal the item; an equal result from older settings cannot pass.');

// The same source and artifact can have different resolved settings in Draft
// and Live. An edit must carry the chosen values rather than compiled defaults.
useOldValues = false;
const fork = store.read();
const draftSource = { ...fork.draft.source, params: empty,
  cases: fork.draft.source.cases.map(({ id, initial, actions }) => ({ id, initial, actions, expected: actions.map(action =>
    ({ step: action.id, facts: { shown: action.args.available, reason: originalReason } })) })) };
fork.draft = { ...fork.draft, source: draftSource, sourceDigest: digest(json(draftSource)), revisionId: 'draft-fork' };
delete fork.draft.evidence;
delete fork.draft.approval;
const forkDb = new DatabaseSync(':memory:');
try {
  const forkStore = sqliteStore(forkDb);
  assert.equal(await forkStore.append({ ...fork, version: 1, operationId: 'fixture-fork', request: 'fixture' }, () => {}), true);
  const studio = createAuthoring({ host: fixed, provider, store: forkStore });
  const editCommand = async (kind, operationId, scope) => {
    const before = await studio.read(session);
    const revisionId = kind === 'live' ? fork.active.revisionId : 'draft-fork';
    return { action: 'send', version: before.version, operationId, text: wordingEdit,
      edit: { kind, id: revisionId, ...(before.proposal && { replaceOfferId: before.proposal.id }),
        ...(scope !== undefined && { wording: scope }) } };
  };
  const edit = async (kind, operationId, scope) => {
    expectedScope = scope;
    return studio.command(session, await editCommand(kind, operationId, scope));
  };
  compilationDefaults = empty;
  await assert.rejects(edit('live', 'changed-defaults'), { diagnostics: [{ code: 'INVALID_TOOL_ARGUMENTS', path: '/arguments' }] });
  assert.equal((await studio.read(session)).proposal, undefined);
  compilationDefaults = defaults;
  omitExample = 'Excluded';
  await assert.rejects(edit('live', 'missed-nonempty-exclusion'), { diagnostics: [{ code: 'EXAMPLES_INCOMPLETE', path: '/cases' }] });
  assert.match(correction.next, /excluded projects/);
  omitExample = undefined;
  correction = undefined;
  const liveEdit = await edit('live', 'proved-nonempty-exclusion');
  assert.equal(correction, undefined);
  assert.deepEqual(liveEdit.proposal.source.params, defaults);
  assert.deepEqual(JSON.parse(liveEdit.proposal.source.programs[0].source).params.defaults, defaults);
  omitExample = 'Unavailable';
  await assert.rejects(edit('draft', 'missed-availability'), { diagnostics: [{ code: 'EXAMPLES_INCOMPLETE', path: '/cases' }] });
  assert.match(correction.next, /item is available/);
  omitExample = undefined;
  useOldValues = true;
  await assert.rejects(edit('draft', 'wrong-witness'), { diagnostics: [{ code: 'EXAMPLES_UNAVAILABLE', path: '/cases/0' }] });
  useOldValues = false;
  omitWitness = true;
  await assert.rejects(edit('draft', 'missing-witness'), { diagnostics: [{ code: 'EXAMPLES_UNAVAILABLE', path: '/cases/0' }] });
  omitWitness = false;
  correction = undefined;
  inline = true;
  assert.deepEqual((await edit('draft', 'empty-inline')).proposal.source.params, empty);
  assert.equal(correction, undefined);
  inline = false;
  const originalDraft = forkStore.read().draft;
  const previous = (await studio.read(session)).proposal;
  probe = 'wrongExpectation';
  await assert.rejects(edit('draft', 'wrong-first-expectation'), { diagnostics: [{ code: 'EXAMPLES_FAILED', path: '/cases' }] });
  assert.deepEqual((await componentEdit(originalDraft)).diagnostics, [{ code: 'EXAMPLES_FAILED', path: '/cases' }]);
  probe = undefined;
  assert.deepEqual((await studio.read(session)).proposal, previous);
  assert.deepEqual(forkStore.read().draft, originalDraft);
  repairEdit = 'claim';
  await assert.rejects(edit('draft', 'changed-claim'), { code: 'SHARED_OFFER_INVALID' });
  assert.deepEqual((await studio.read(session)).proposal, previous);
  assert.deepEqual(forkStore.read().draft, originalDraft);
  repairEdit = 'sibling';
  await assert.rejects(edit('draft', 'changed-sibling'), { diagnostics: [{ code: 'REPAIR_CHANGED_CANDIDATE', path: '/programs' }] });
  assert.deepEqual((await componentEdit(originalDraft)).diagnostics, [{ code: 'REPAIR_CHANGED_CANDIDATE', path: '/programs' }]);
  assert.deepEqual((await studio.read(session)).proposal, previous);
  for (const [suffix, scope, code] of [
    ['bad-shape', { ...wording, extra: 'scope' }, 'INVALID_COMMAND'],
    ['null-scope', null, 'INVALID_COMMAND'],
    ['unavailable', { ...wording, hook: 'Absent' }, 'STALE_CONTEXT'],
    ['not-a-literal', { ...wording, returnField: 'shown' }, 'STALE_CONTEXT'],
  ]) {
    const calls = providerCalls;
    await assert.rejects(edit('draft', suffix, scope), { code });
    assert.equal((await componentEdit(originalDraft, scope)).code, code);
    assert.equal(providerCalls, calls);
  }
  const beforeAmbiguous = providerCalls;
  const ambiguous = { ...isolation, operations: isolation.operations.map(operation => ({
    ...operation, entrypoints: [entrypoint, 'AnotherHook'],
  })) };
  assert.equal((await componentEdit(originalDraft, wording, { scopeIsolation: ambiguous })).code, 'STALE_CONTEXT');
  assert.equal(providerCalls, beforeAmbiguous);
  for (const [name, initial, retry] of [
    ['first-coherent', 'coherent'], ['defaults-override', 'override'], ['provider-scope', 'scope'],
    ['logic', 'logic'], ['retry-coherent', undefined, 'coherent'],
  ]) {
    probe = initial;
    repairEdit = retry;
    const before = observations;
    const calls = providerCalls;
    await assert.rejects(edit('draft', name, wording), { code: 'SHARED_OFFER_INVALID' });
    const rejected = await componentEdit(originalDraft, wording);
    assert.equal(rejected.code, 'SHARED_OFFER_INVALID');
    assert.equal(rejected.proposal, undefined);
    assert.equal(providerCalls - calls, retry ? 4 : 2);
    assert.equal(observations, before);
    assert.deepEqual((await studio.read(session)).proposal, previous);
    assert.deepEqual(forkStore.read().draft, originalDraft);
    assert.deepEqual(await studio.selected(), selected);
  }
  repairEdit = undefined;
  probe = 'capture';
  const captured = await editCommand('draft', 'capture-wording', { ...wording });
  const denied = { ...session, async authorize() { return false; } };
  const invalid = { ...captured, edit: { ...captured.edit, wording: null } };
  const callsBeforeCapture = providerCalls;
  const observedBeforeCapture = observations;
  await assert.rejects(studio.command(denied, invalid), { code: 'STALE_CONTEXT' });
  const pending = studio.command(session, captured);
  delete captured.edit.wording;
  await assert.rejects(pending, { code: 'SHARED_OFFER_INVALID' });
  await assert.rejects(studio.command(session, captured), { code: 'STALE_CONTEXT' });
  assert.deepEqual((await studio.read(session)).proposal, previous);
  assert.deepEqual(forkStore.read().draft, originalDraft);
  assert.deepEqual(await studio.selected(), selected);
  const captureTurn = createAuthoringState(componentIds);
  const componentCapture = await componentEdit(originalDraft, { ...wording }, {
    turn: captureTurn, afterStart: input => { input.edit.wording.expectedField = 'shown'; },
  });
  assert.equal(componentCapture.code, 'SHARED_OFFER_INVALID');
  assert.equal(componentCapture.proposal, undefined);
  assert.equal((await componentEdit(originalDraft, undefined, { turn: captureTurn })).code, 'DUPLICATE_INPUT');
  assert.equal(providerCalls - callsBeforeCapture, 2);
  assert.equal(observations, observedBeforeCapture);
  assert.equal(capturedScopes.length, 2);
  for (const line of capturedScopes) assert.ok(line?.includes(JSON.stringify(wording)));

  probe = 'coherent';
  const freeForm = await edit('draft', 'free-form');
  const freeFormComponent = await componentEdit(originalDraft);
  for (const { proposal } of [freeForm, freeFormComponent]) {
    const delta = proposal.source.review.examples.find(item => item.id === 'Excluded').changes;
    assert.ok(delta.some(change => change.part === 'facts' && change.name === 'shown' && change.before === true && change.after === false));
  }
  assert.deepEqual(forkStore.read().draft, originalDraft);
  probe = undefined;
  repairEdit = 'correct';
  const offered = await edit('draft', 'repaired-draft', wording);
  assert.equal(correction.remainingAttempts, 1);
  const repairedSource = offered.proposal.source;
  assert.deepEqual(repairedSource.params, empty);
  const repairedProgram = JSON.parse(originalDraft.source.programs[0].source);
  repairedProgram.return.record.reason = { cel: JSON.stringify(revisedReason) };
  assert.deepEqual(JSON.parse(repairedSource.programs[0].source), repairedProgram);
  assert.deepEqual(repairedSource.cases, originalDraft.source.cases.map(item => ({ ...item,
    expected: item.expected.map(row => ({ ...row, facts: { ...row.facts, reason: revisedReason } })),
  })));
  assert.equal(readBundle({ ...repairedSource, artifacts: forkStore.read().proposal.artifacts }, host.resolveDefinition).configDigest, alternate.configDigest);
  assert.deepEqual(forkStore.read().draft, originalDraft);
  const component = await componentEdit(originalDraft, wording);
  assert.equal(component.status, 'AWAITING_USER', JSON.stringify(component));
  assert.deepEqual(component.proposal.source, repairedSource);
  assert.equal(component.proposal.bundleDigest, forkStore.read().proposal.bundleDigest);
  repairEdit = undefined;
  correction = undefined;
  const direct = await editCommand('draft', 'empty-draft', wording);
  expectedScope = wording;
  const confirmedWording = await studio.command(session, direct);
  const calls = providerCalls;
  assert.deepEqual((await studio.command(session, direct)).replay, { status: 'COMPLETE' });
  await assert.rejects(studio.command(session, { ...direct, edit: { ...direct.edit, wording: { ...wording, expectedField: 'shown' } } }), { code: 'STALE_CONTEXT' });
  assert.equal(providerCalls, calls);
  const componentTurn = createAuthoringState(componentIds);
  assert.deepEqual((await componentEdit(originalDraft, wording, { turn: componentTurn })).proposal.source, confirmedWording.proposal.source);
  const componentCalls = providerCalls;
  assert.equal((await componentEdit(originalDraft, { ...wording, expectedField: 'shown' }, { turn: componentTurn })).code, 'DUPLICATE_INPUT');
  assert.equal(providerCalls, componentCalls);
  assert.equal(correction, undefined);
  assert.deepEqual(confirmedWording.proposal.source.params, empty);
  const revised = JSON.parse(confirmedWording.proposal.source.programs[0].source);
  const exact = JSON.parse(fork.draft.source.programs[0].source);
  exact.return.record.reason.literal = revisedReason;
  assert.deepEqual(revised, exact);
  assert.ok(confirmedWording.proposal.source.cases.every(item => item.expected[0].facts.reason === revisedReason));
  const confirmed = await studio.command(session, { action: 'confirm', version: confirmedWording.version, operationId: 'confirm-wording' });
  assert.equal(confirmed.draft.evidence.configDigest, alternate.configDigest);
  assert.ok(confirmed.draft.evidence.eligible);
  assert.deepEqual(await studio.selected(), selected);
  console.log('Exact empty settings permit a wording-only edit. Missing coverage and missing or stale witnesses still fail.');
} finally { forkDb.close(); }

async function componentEdit(revision, scope, { turn = createAuthoringState(componentIds), scopeIsolation = isolation, afterStart } = {}) {
  expectedScope = scope;
  const packetOptions = { settings: true, evaluation: true, current: true, shared: true, collection: 'v11' };
  const guide = await loadPreparationPacket(await readPackagedPreparationPacket(packetOptions), packetOptions);
  const { programs, agreement, cases, params, view } = revision.source;
  const editSource = { kind: 'draft', id: revision.revisionId, programs, agreement, cases, params, view: view ?? null };
  const { entries, snapshot } = host.discover();
  const described = guide.readHostSemantics(semantics, entries);
  const base = digest('configured-component');
  const compiler = createCompiler();
  const resolveDefinition = host.resolveDefinition;
  const check = () => {};
  const displayedEdit = displayedCandidateEdit(editSource, wordingEdit);
  const handler = miniAppAuthoringHandler(guide, {
    compiler, check, resolveDefinition, validatePlan() {}, hostId: host.id, target: host.id, base,
    snapshot: () => snapshot, isolation, isolationDigest: digest(json(isolation)), described: () => described,
    params, saved: () => cases, comparison: () => cases,
    examine: (prepared, altered, { signal }) => verifyProposal(guide, prepared, altered, {
      compiler, resolveDefinition, hostId: host.id, isolation, check, signal,
      run: ({ scenario, ...source }) => observe(readBundle(source, resolveDefinition, { isolation }), scenario, { ...options, signal }),
    }),
  });
  const input = { id: 'component-edit', expectedVersion: turn.version, text: wordingEdit,
    edit: { kind: 'draft', id: revision.revisionId, ...(scope !== undefined && { wording: scope }) } };
  const result = runAuthoringTurn({
    provider, context: { ...componentIds, async current() { return true; }, checkpoint() {} }, state: turn, input,
    host: { readDraft: () => ({ revisionId: revision.revisionId, draftVersion: 0, suiteDigest: null }),
      discover: () => ({ ...described, editSource, base, snapshot, isolation: scopeIsolation }) },
    instructions: guide.instructions, discoverBeforeReply: true,
    tools: [clarificationTool, displayedEdit.tool(guide.prepareCandidateTool(isolation, entries, { base, snapshot }))],
    hostTools: { prepare_candidate: { ...handler, run: (host, args, controls) =>
      displayedEdit.run(args, candidate => handler.run(host, candidate, controls)) } },
  });
  afterStart?.(input);
  return result;
}

// Pass the installed previous SDK's entry point to exercise a real checkpoint upgrade.
if (process.argv[2]) {
  useOldValues = false;
  const previous = await import(pathToFileURL(resolve(process.argv[2])));
  const db = new DatabaseSync(':memory:');
  try {
    const oldStore = previous.sqliteStore(db);
    const oldSdk = previous.createAuthoring({ host, provider, store: oldStore });
    let appends = 0, observations = 0, dispatches = 0;
    const upgraded = createAuthoring({
      store: { ...oldStore, append(...args) { appends++; return oldStore.append(...args); } },
      host: { ...host, observeCase(...args) { observations++; return host.observeCase(...args); } },
      provider: { complete(...args) { dispatches++; return provider.complete(...args); } },
    });
    const run = async (sdk, action, operationId) => sdk.command(session, {
      action, operationId, version: (await sdk.read(session)).version,
      ...(action === 'send' && { text: 'Hide items in Someday.' }),
    });
    const refuse = async action => {
      const before = oldStore.read();
      await assert.rejects(run(upgraded, action, `refuse-${action}`), { code: 'STALE_CONTEXT' });
      assert.deepEqual(oldStore.read(), before);
      assert.deepEqual({ appends, observations, dispatches }, { appends: 0, observations: 0, dispatches: 0 });
    };
    await run(oldSdk, 'send', 'old-send');
    assert.equal((await upgraded.read(session)).proposal, undefined);
    await refuse('confirm');
    await run(oldSdk, 'confirm', 'old-confirm');
    const oldDraft = (await upgraded.read(session)).draft;
    assert.equal(oldDraft.source.preparation, 'sha256:d570d49e3f6909574f602a5f771d4989c68d354788ed154a751f8d6fc92565ac');
    assert.equal(oldDraft.current, false);
    assert.equal(oldDraft.evidence.passed, true);
    await refuse('check');
    await refuse('approve');
    await run(oldSdk, 'approve', 'old-approve');
    await refuse('activate');
    await run(oldSdk, 'activate', 'old-activate');
    const oldSelection = await oldSdk.selected();
    assert.deepEqual(await upgraded.selected(), oldSelection);
    assert.deepEqual({ appends, observations, dispatches }, { appends: 0, observations: 0, dispatches: 0 });
    await run(upgraded, 'send', 'new-send');
    await run(upgraded, 'confirm', 'new-confirm');
    const successor = (await upgraded.read(session)).draft;
    assert.equal(successor.current, true);
    assert.equal(successor.source.preparation, CONFIGURED_REVIEW_PACKET_PIN);
    await run(upgraded, 'approve', 'new-approve');
    assert.deepEqual(await upgraded.selected(), oldSelection);
    await run(upgraded, 'activate', 'new-activate');
    const updated = await upgraded.selected();
    assert.notEqual(updated.revisionId, oldSelection.revisionId);
    assert.equal(updated.configDigest, oldSelection.configDigest);
    assert.deepEqual(updated.artifacts, oldSelection.artifacts);
    console.log('Previous installed SDK checkpoints stay readable and Live; retired decisions do no work, and a current successor can be activated.');
  } finally { db.close(); }
}
