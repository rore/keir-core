import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { createCompiler } from '@keir/authoring/compiler';
import { json } from '@keir/authoring/identity';
import { checkCollectionExample, evaluateReviewCollection } from '@keir/authoring/review-collection';
import { compareReviewCollections } from '@keir/authoring/review-comparison';
import { bindModel, invokeProgram } from '@keir/runtime-node';
import { prepareMiniApp } from '@keir/runtime-node/mini-app';

const domain = { id: 'example.paper-library', version: '1' }, entrypoint = 'ReviewPaper';
const model = Buffer.from(json({
  format: 'keir-dcm/5', domain, params: 'Settings', hostKey: { source: 'requestKey', type: 'example.PaperRead' },
  capabilities: {},
  types: {
    Id: { kind: 'nominal', base: 'String' },
    Status: { kind: 'enum', values: ['UNREAD', 'REVIEWED'] },
    StatusList: { kind: 'list', element: 'Status', maxItems: 2 },
    Paper: { kind: 'record', fields: { status: 'Status' } },
    Settings: { kind: 'record', fields: { statuses: 'StatusList' } },
    Result: { kind: 'record', fields: { visible: 'Boolean', section: 'String', reason: 'String' } },
  },
  entrypoints: { [entrypoint]: {
    trigger: 'REQUEST', placement: 'ON_READ', input: 'Paper', output: 'Result', effectGrant: 0,
    event: { idType: 'Id', sourceType: 'Id' },
    consumer: { id: 'example.paperReview', kind: 'EVALUATION', version: '1' },
  } },
}));
const { boundModel, diagnostic } = bindModel(model, {});
assert.equal(diagnostic, null);
const record = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const string = { type: 'string' }, boolean = { type: 'boolean' };
const settings = { statuses: ['UNREAD'] };
const fields = { collation: 'utf16-code-unit', groups: ['shelf'], sort: { year: 'integer' }, maxPerGroup: 2 };
const collection = { entrypoint, operation: 'paper.review', visibleField: 'visible', reasonField: 'reason', fields };
const view = { entrypoint, sectionField: 'section', sections: [{ id: 'queue', label: 'Reading queue' }],
  collection: { groupBy: 'shelf', order: [{ field: 'year', direction: 'desc', missing: 'last' }], limit: 1 } };
const semantics = {
  format: 'keir-host-semantics/1', version: 1, compatibleWith: [], incompatibleWith: [], domains: [domain],
  events: { [entrypoint]: { label: 'Review a paper', when: 'While opening the reading queue.', startedBy: 'A reader.',
    input: 'Whether the paper has been reviewed.', result: 'Whether it appears in the reading queue.', failure: 'No result is available.' } },
  operations: {}, relationships: [], limits: [],
  fields: {
    [`${entrypoint}.status`]: { label: 'reading status', values: { UNREAD: 'unread', REVIEWED: 'reviewed' } },
    [`${entrypoint}.visible`]: { label: 'visible' },
    [`${entrypoint}.section`]: { label: 'section' },
    [`${entrypoint}.reason`]: { label: 'reason' },
    [`${entrypoint}.params.statuses`]: { label: 'included reading statuses' },
  },
};
let refusePlan = false;
let refuseAfterObservation = false;
let observations = 0;
const host = {
  id: domain.id, models: [model], semantics,
  isolation: { initial: record({}), collection, operations: [{ id: collection.operation, entrypoints: [entrypoint],
    input: record({ status: { enum: ['UNREAD', 'REVIEWED'] }, collection: record({ group: record({ id: string, label: string }),
      keys: record({ year: { type: 'integer' } }) }) }),
    observation: record({ visible: boolean, section: string, reason: string }),
  }] },
  validatePlan() {
    if (refusePlan) throw new Error('Paper scope changed.');
  },
  async observeCase({ actions, caseDigest, manifestBytes, artifacts, params }) {
    observations++;
    if (refuseAfterObservation) refusePlan = true;
    const bundle = prepareMiniApp(manifestBytes, artifacts, { [entrypoint]: boundModel }, params);
    const rows = [], invocations = [];
    for (const { id, args } of actions) {
      const outcome = await invokeProgram(bundle.hooks[entrypoint], { status: args.status }, {
        event: { id, source: id }, requestKey: {}, bindings: {},
        deadline: { clock: { nowMs: () => 0 }, expiresAtMs: 1000 },
      });
      assert.equal(outcome.classification, 'COMPLETED');
      assert.deepEqual(outcome.effects, []);
      rows.push({ step: id, state: 'KNOWN', facts: outcome.result });
      invocations.push({ step: id, entrypoint, configDigest: outcome.configDigest });
    }
    return { caseDigest, bundleDigest: bundle.bundleDigest, rows, invocations };
  },
};
const papers = [
  { id: 'Earlier', shelf: 'methods', year: 2021, reviewed: false },
  { id: 'Reviewed', shelf: 'methods', year: 2026, reviewed: true },
  { id: 'Newer', shelf: 'methods', year: 2024, reviewed: false },
  { id: 'Atlas', shelf: 'theory', year: 2022, reviewed: false },
];
const paperSnapshot = structuredClone(papers);
const shown = { visible: true, section: 'queue', reason: 'In the reading queue' };
const hidden = { visible: false, section: '', reason: '' };
const actions = papers.map(({ id, shelf, year, reviewed }) => ({
  id, operation: collection.operation, args: { status: reviewed ? 'REVIEWED' : 'UNREAD',
    collection: { group: { id: shelf, label: shelf }, keys: { year } } },
  facts: id === 'Reviewed' ? hidden : shown,
}));
const expected = { groups: [{ id: 'methods', matched: 2, shown: ['Newer'] }, { id: 'theory', matched: 1, shown: ['Atlas'] }],
  hidden: 1, belowCutoff: 1 };
let calls = 0;
const provider = { async complete({ input, toolResult }) {
  calls++;
  assert.equal(toolResult, undefined, 'The first reply should be sufficient.');
  const { currentContext: { base, snapshot, entries } } = JSON.parse(input);
  const candidate = { base, snapshot, view, agreement: { outcomes: ['Show the newest unread paper on each shelf.'], exclusions: [] },
    programs: [{ model: entries[0].model.digest, entrypoint, domain, name: calls === 1 ? 'reading-queue' : 'alternate-queue',
      params: { type: 'Settings', defaults: json(settings) },
      steps: [{ id: 'visible', let: { cel: 'input.status in params.statuses' } }],
      return: [{ name: 'visible', value: { cel: 'visible' } }, { name: 'section', value: { cel: 'visible ? "queue" : ""' } },
        { name: 'reason', value: { cel: 'visible ? "In the reading queue" : ""' } }] }],
    cases: [{ id: 'Shelves', initial: {}, actions, collectionExpected: expected }],
  };
  return { text: '', usage: { inputTokens: 1, outputTokens: 1 },
    calls: [{ id: 'paper-view', name: 'prepare_candidate', arguments: { candidate } }] };
} };
using db = new DatabaseSync(':memory:');
const store = sqliteStore(db);
const compiler = createCompiler();
let compilations = 0;
const config = { host, store, provider, compiler: {
  compile(...args) { compilations++; return compiler.compile(...args); },
  compileBatch(...args) { compilations++; return compiler.compileBatch(...args); },
} };
const studio = createAuthoring(config);
const session = { actor: 'reader', sessionId: 'reading', authorize() {} };
let state = await studio.read(session);
const command = (action, operationId, fields = {}) => ({
  action, operationId, version: state.version, ...fields,
});
async function run(action, operationId = action, fields) {
  state = await studio.command(session, command(action, operationId, fields));
}
for (const action of ['send', 'confirm', 'approve', 'activate']) {
  await run(action, action, action === 'send'
    ? { text: 'Show the newest unread paper on each shelf, and let me change whether reviewed papers are hidden.' } : {});
  if (action === 'send') assert.ok(state.proposal, JSON.stringify(state));
  if (action === 'confirm') assert.equal(state.draft.evidence.eligible, true);
}
const live = await createAuthoring(config).selected();
assert.deepEqual(live.params, settings);
assert.deepEqual(live.view, view);
assert.deepEqual(state.active.source.cases[0].collectionExpected, expected);
assert.equal(state.active.evidence.configDigest, live.configDigest);
const active = store.read().active;
const params = { statuses: ['UNREAD', 'REVIEWED'] };
const revised = { caseId: 'Shelves', expected: [
  { step: 'Earlier', facts: shown }, { step: 'Reviewed', facts: shown }, { step: 'Newer', facts: shown }, { step: 'Atlas', facts: shown },
], collectionExpected: { groups: [{ id: 'methods', matched: 3, shown: ['Reviewed'] },
  { id: 'theory', matched: 1, shown: ['Atlas'] }], hidden: 0, belowCutoff: 2 } };
const edit = () => ({ source: { kind: 'live', id: live.revisionId }, params, expectations: [revised] });
const settingsCommand = (operationId, fields = edit()) => command('revise-settings', operationId, fields);
async function refused(input, error, authorization = session) {
  const before = store.read();
  await assert.rejects(studio.command(authorization, input), error);
  assert.deepEqual(store.read(), before);
  assert.equal(store.receipt(input.operationId), undefined);
}
await run('send', 'another-offer', { text: 'Show the most recent unread papers on each shelf.' });
assert.ok(state.proposal);
await refused(settingsCommand('pending-offer'), { code: 'STALE_CONTEXT' });
await run('confirm', 'other-draft');
assert.notEqual(state.draft.bundleDigest, live.bundleDigest);
const providerCalls = calls, compileCalls = compilations;
const originalCase = active.source.cases[0];
assert.equal(state.active.revisionId, live.revisionId);
await refused(settingsCommand('wrong-kind', { ...edit(), source: { kind: 'draft', id: live.revisionId } }), { code: 'STALE_CONTEXT' });
await refused({ ...settingsCommand('stale-version'), version: state.version - 1 }, { code: 'STALE_CONTEXT' });
await refused(settingsCommand('no-change', { ...edit(), params: settings }), { code: 'STALE_CONTEXT' });
await refused(settingsCommand('bad-params', { ...edit(), params: { statuses: ['UNKNOWN'] } }));
await refused(settingsCommand('incomplete', { ...edit(), expectations: [{ ...revised, expected: revised.expected.slice(1) }] }), { code: 'INVALID_COMMAND' });
await refused(settingsCommand('wrong-step', { ...edit(), expectations: [{ ...revised, expected: [...revised.expected].reverse() }] }), { code: 'INVALID_COMMAND' });
await refused(settingsCommand('bad-count', { ...edit(),
  expectations: [{ ...revised, collectionExpected: { ...revised.collectionExpected, belowCutoff: 0 } }],
}), { code: 'CASE_EXPECTATIONS_INVALID' });
await refused(settingsCommand('missing-cutoff-witness', { ...edit(), expectations: [{
  caseId: 'Shelves',
  expected: [{ step: 'Earlier', facts: hidden }, { step: 'Reviewed', facts: shown },
    { step: 'Newer', facts: hidden }, { step: 'Atlas', facts: shown }],
  collectionExpected: { groups: [{ id: 'methods', matched: 1, shown: ['Reviewed'] },
    { id: 'theory', matched: 1, shown: ['Atlas'] }], hidden: 2, belowCutoff: 0 },
}] }), { code: 'CASE_COVERAGE_UNAVAILABLE' });
let getterCalls = 0;
for (const root of [[], () => {}]) {
  Object.defineProperties(root, {
    action: { get() { getterCalls++; throw new Error('Unexpected root action access.'); } },
    operationId: { value: 'invalid-root' },
  });
  await refused(root, { code: 'STALE_CONTEXT' }, { ...session, authorize: () => false });
  await refused(root, { code: 'INVALID_COMMAND' });
}
const proxy = new Proxy({ operationId: 'proxy-root' }, {
  ownKeys() { getterCalls++; throw new Error('Unexpected proxy access.'); },
});
await refused(proxy, { code: 'STALE_CONTEXT' }, { ...session, authorize: () => false });
await refused(proxy, { code: 'INVALID_COMMAND' });
const malformed = settingsCommand('accessor', { ...edit(), params: { get statuses() {
  getterCalls++;
  return params.statuses;
} } });
await refused(malformed, { code: 'STALE_CONTEXT' }, { ...session, authorize: () => false });
await refused(malformed, { code: 'INVALID_COMMAND' });
assert.equal(getterCalls, 0);
refusePlan = true;
await refused(settingsCommand('invalid-host-plan'), /Paper scope changed/);
refusePlan = false;

// Old expectations are internally consistent but wrong for the new settings.
await run('revise-settings', 'wrong-expectations', { ...edit(), expectations: [
  { caseId: originalCase.id, expected: originalCase.expected, collectionExpected: originalCase.collectionExpected },
] });
assert.equal(state.draft.evidence.passed, false);
await refused(command('approve', 'refuse-wrong-approval'), { code: 'STALE_CONTEXT' });
assert.deepEqual(store.read().active, active);

// Lose plan clearance during observation, after saving but before committing evidence.
refuseAfterObservation = true;
const original = settingsCommand('settings-draft');
const mutable = structuredClone(original);
const pending = studio.command({ ...session, async authorize() {} }, mutable);
mutable.params.statuses[1] = 'UNKNOWN';
mutable.expectations[0].expected[1].facts.visible = false;
await assert.rejects(pending, /Paper scope changed/);
const reopened = createAuthoring(config);
const beforeReplay = store.read();
assert.equal(beforeReplay.phase.status, 'SAVED_UNCHECKED');
assert.equal(beforeReplay.draft.evidence, undefined);
assert.deepEqual(beforeReplay.draft.source.params, params);
assert.deepEqual(beforeReplay.draft.source.cases[0].expected, revised.expected);
await assert.rejects(reopened.command(session, mutable), { code: 'STALE_CONTEXT' });
state = await reopened.command(session, original);
assert.deepEqual(state.replay, { status: 'SAVED_UNCHECKED', revisionId: state.draft.revisionId });
assert.deepEqual(store.read(), beforeReplay);
const revisionId = state.draft.revisionId;
const beforeDeniedCheck = observations;
await refused(command('check', 'denied-recovery'), /Paper scope changed/);
assert.equal(observations, beforeDeniedCheck);
await refused(command('approve', 'denied-approval'), { code: 'STALE_CONTEXT' });
await refused(command('activate', 'denied-activation'), { code: 'STALE_CONTEXT' });
assert.deepEqual(await reopened.selected(), live);

// Check must also revalidate before storing evidence if the plan changed again.
refusePlan = false;
await refused(command('check', 'late-denied-recovery'), /Paper scope changed/);
assert.equal(observations, beforeDeniedCheck + 1);
assert.deepEqual(store.read(), beforeReplay);
refuseAfterObservation = false;
refusePlan = false;
await run('check', 'check-settings');
assert.equal(state.draft.revisionId, revisionId);
assert.equal(state.draft.evidence.eligible, true);
assert.equal(state.draft.approved, false);
assert.notEqual(state.draft.evidence.id, active.evidence.id);
assert.notEqual(state.draft.evidence.configDigest, live.configDigest);
assert.ok(state.draft.evidence.cases[0].invocations.every(({ configDigest }) => configDigest === state.draft.evidence.configDigest));
assert.deepEqual(state.draft.source.programs, active.source.programs);
assert.deepEqual(state.draft.source.cases[0].actions, originalCase.actions);
assert.deepEqual(state.draft.source.view, active.source.view);
assert.deepEqual(store.read().draft.artifacts, active.artifacts);
assert.equal(state.draft.bundleDigest, live.bundleDigest);
await run('approve', 'approve-settings');
assert.deepEqual(await reopened.selected(), live);
assert.deepEqual(store.read().active, active);
await run('activate', 'activate-settings');
const alternate = await reopened.selected();
assert.equal(alternate.revisionId, revisionId);
assert.equal(alternate.bundleDigest, live.bundleDigest);
assert.deepEqual(alternate.artifacts, live.artifacts);
assert.deepEqual(alternate.params, params);
await run('revise-settings', 'settings-from-draft', { source: { kind: 'draft', id: alternate.revisionId }, params: settings,
  expectations: [{ caseId: originalCase.id, expected: originalCase.expected, collectionExpected: originalCase.collectionExpected }] });
assert.equal(state.draft.evidence.eligible, true);
assert.notEqual(state.draft.revisionId, revisionId);
assert.equal(state.draft.evidence.configDigest, live.configDigest);
assert.deepEqual(await reopened.selected(), alternate);
assert.equal(calls, providerCalls);
assert.equal(compilations, compileCalls);

// A reader sees a projection of the same papers under each exact configuration.
async function project(bundle) {
  const native = prepareMiniApp(bundle.manifestBytes, bundle.artifacts, { [entrypoint]: boundModel }, bundle.params);
  return evaluateReviewCollection({
    snapshot: { records: papers, complete: true }, maxRecords: papers.length,
    sections: view.sections, collection: view.collection, declarations: fields,
    deadline: { clock: { nowMs: () => 0 }, expiresAtMs: 1000 },
    authorize: session.authorize, assertCurrent() { assert.deepEqual(papers, paperSnapshot); },
    async evaluate({ id, shelf, year, reviewed }, deadline) {
      const outcome = await invokeProgram(native.hooks[entrypoint], { status: reviewed ? 'REVIEWED' : 'UNREAD' }, {
        event: { id, source: id }, requestKey: {}, bindings: {}, deadline,
      });
      assert.equal(outcome.classification, 'COMPLETED', JSON.stringify(outcome));
      assert.equal(outcome.configDigest, bundle.configDigest);
      assert.deepEqual(outcome.effects, []);
      const { visible, section, reason } = outcome.result;
      return visible
        ? { state: 'SHOWN', sectionId: section, reason, group: { id: shelf, label: shelf }, keys: { year } }
        : { state: 'HIDDEN' };
    },
  });
}
const originalView = await project(live);
const alternateView = await project(alternate);
assert.equal(checkCollectionExample(expected, originalView), 'PASS');
assert.equal(checkCollectionExample(revised.collectionExpected, alternateView), 'PASS');
const comparison = compareReviewCollections(originalView, alternateView);
assert.equal(comparison.definitive, true);
assert.deepEqual(Object.fromEntries(comparison.rows.map(({ id, live, draft }) => [id, [live, draft]])), {
  Atlas: ['SHOWN', 'SHOWN'], Earlier: ['BELOW_CUTOFF', 'BELOW_CUTOFF'],
  Newer: ['SHOWN', 'BELOW_CUTOFF'], Reviewed: ['HIDDEN', 'SHOWN'],
});
assert.deepEqual(papers, paperSnapshot);
