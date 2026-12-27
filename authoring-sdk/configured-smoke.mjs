// Run from a consumer of the installed configured SDK and runtime.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { digest, json } from '@keir/authoring/identity';
import { SETTINGS_PACKET_PIN } from '@keir/authoring/preparation-packet';
import { observe, readBundle } from '@keir/authoring/verification';
import { bindModel, invokeProgram } from '@keir/runtime-node';
import { prepareMiniApp } from '@keir/runtime-node/mini-app';

const domain = { id: 'example.configured-review', version: '1' };
const entrypoint = 'Review';
const defaults = { excluded: ['someday'] };
const dcm = {
  format: 'keir-dcm/5', domain, hostKey: { source: 'requestKey', type: 'example.Request' },
  params: 'Settings', capabilities: {},
  types: {
    ItemId: { kind: 'nominal', base: 'String' },
    ProjectId: { kind: 'nominal', base: 'String' },
    ProjectIds: { kind: 'list', element: 'ProjectId', maxItems: 8 },
    Settings: { kind: 'record', fields: { excluded: 'ProjectIds' } },
    Input: { kind: 'record', fields: { project: 'ProjectId' } },
    Output: { kind: 'record', fields: { shown: 'Boolean' } },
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
  input: schema({ project: { type: 'string' } }), observation: schema({ shown: { type: 'boolean' } }) }] };
const semantics = {
  format: 'keir-host-semantics/1', version: 1, compatibleWith: [], incompatibleWith: [], domains: [domain],
  events: { Review: { label: 'Review an item', when: 'On read.', startedBy: 'Reading.', input: 'One project.',
    result: 'Whether the item is shown.', failure: 'No result is available.' } },
  operations: {}, limits: [], relationships: [],
  fields: {
    'Review.project': { label: 'item’s project' },
    'Review.shown': { label: 'shown' },
    'Review.params.excluded': { label: 'excluded projects' },
  },
};
let useOldValues = false;
const host = {
  id: domain.id,
  discover: () => ({ status: 'COMPLETE', snapshot: 'fixture', entries: [{
    model, format: dcm.format, domain, params: dcm.params, entrypoints: dcm.entrypoints, capabilities: dcm.capabilities, types: dcm.types,
  }] }),
  semantics: () => semantics,
  isolation: () => isolation,
  resolveDefinition: () => definition,
  async observeCase({ actions, caseDigest, manifestBytes, artifacts, params, ...request }) {
    assert.ok(!Object.hasOwn(request, 'configDigest'));
    const bundle = prepareMiniApp(manifestBytes, artifacts, { [entrypoint]: boundModel }, useOldValues ? defaults : params);
    const rows = [], invocations = [];
    for (const { id, args } of actions) {
      const outcome = await invokeProgram(bundle.hooks[entrypoint], args, { event: { id, source: 'sample' }, requestKey: {},
        bindings: {}, deadline: { clock: { nowMs: () => 0 }, expiresAtMs: 1000 } });
      assert.equal(outcome.classification, 'COMPLETED');
      assert.deepEqual(outcome.effects, []);
      invocations.push({ step: id, entrypoint, configDigest: outcome.configDigest });
      rows.push({ step: id, state: 'KNOWN', facts: outcome.result });
    }
    return { bundleDigest: bundle.bundleDigest, caseDigest, invocations, rows };
  },
};
function example(id, project, shown) {
  return { id, initial: {}, actions: [{ id: 'Read', operation: 'review.item', args: { project }, facts: { shown } }] };
}
const provider = {
  async complete({ input }) {
    const { currentContext: { base, snapshot } } = JSON.parse(input);
    return { text: '', usage: { inputTokens: 1, outputTokens: 1 }, calls: [{
      id: 'prepare', name: 'prepare_candidate', arguments: { candidate: {
        base, snapshot, view: null, agreement: { outcomes: ['Hide items in excluded projects.'], exclusions: [] },
        programs: [{ model: model.digest, entrypoint, domain, name: 'review', params: { type: dcm.params, defaults: json(defaults) },
          steps: [{ id: 'visible', let: { cel: '!(input.project in params.excluded)' } }],
          return: [{ name: 'shown', value: { cel: 'visible' } }] }],
        cases: [example('Ordinary', 'work', true), example('Excluded', 'someday', false)],
      } },
    }] };
  },
};
const store = sqliteStore(new DatabaseSync(':memory:'));
let staleWitness;
const authoring = createAuthoring({ host, provider, store: {
  ...store,
  read() {
    const snapshot = store.read();
    if (staleWitness) snapshot.draft.evidence.cases[0].invocations[0].configDigest = staleWitness;
    return snapshot;
  },
} });
const session = { actor: 'example', sessionId: 'fixture', authorize() {} };
let state = await authoring.read(session);
async function command(action, operationId = action) {
  state = await authoring.command(session, { action, version: state.version, operationId,
    ...(action === 'send' && { text: 'Hide items in Someday.' }) });
}
await command('send');
await command('confirm');
const alternate = readBundle({ ...state.draft.source, artifacts: store.read().draft.artifacts, params: { excluded: [] } }, host.resolveDefinition);
staleWitness = alternate.configDigest;
await assert.rejects(command('approve', 'approve-stale-witness'), { code: 'STALE_CONTEXT' });
staleWitness = undefined;
assert.equal((await authoring.read(session)).draft.approved, false);
await command('approve');
await command('activate');
const selected = await authoring.selected();
assert.deepEqual(selected.params, defaults);
assert.equal(state.active.source.preparation, SETTINGS_PACKET_PIN);
assert.equal(state.active.evidence.configDigest, selected.configDigest);

const source = { ...state.active.source, artifacts: selected.artifacts };
const live = readBundle(source, host.resolveDefinition);
const draft = alternate;
assert.equal(live.bundleDigest, draft.bundleDigest);
assert.notEqual(live.configDigest, draft.configDigest);
assert.deepEqual(live.bindings[entrypoint].artifact, draft.bindings[entrypoint].artifact);
assert.throws(() => readBundle({ ...source, params: undefined }, host.resolveDefinition), { code: 'SETTINGS_INVALID' });
const options = { host, isolation, actor: session.actor, target: host.id };
const [ordinary, someday] = source.cases;
assert.equal((await observe(live, ordinary, options)).outcome.status, 'PASS');
assert.equal((await observe(live, someday, options)).outcome.status, 'PASS');
assert.equal((await observe(draft, someday, options)).outcome.status, 'FAIL');
const independentlyChanged = { ...someday, expected: [{ step: 'Read', facts: { shown: true } }] };
assert.equal((await observe(draft, independentlyChanged, options)).outcome.status, 'PASS');
useOldValues = true;
await assert.rejects(observe(draft, ordinary, options), { code: 'INVALID_INVOCATION_EVIDENCE' });
console.log('Configured authoring pins checked values. Empty exclusions reveal the item; an equal result from older settings cannot pass.');
