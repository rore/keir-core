import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { createCompiler } from '@keir/authoring/compiler';
import { digest, json } from '@keir/authoring/identity';
import { COLLECTION_PACKET_PIN } from '@keir/authoring/preparation-packet';
import { checkCollectionExample, evaluateReviewCollection } from '@keir/authoring/review-collection';
import { bindModel, invokeProgram, prepareProgram } from '@keir/runtime-node';
import { prepareMiniApp } from '@keir/runtime-node/mini-app';

// Super Productivity-shaped fixture. Planned day and due date are independent.
const domain = { id: 'example.plannedTasks', version: '1' };
const entrypoint = 'ReviewTask';
const modelBytes = Buffer.from(json({
  format: 'keir-dcm/4', domain, hostKey: { source: 'requestKey', type: 'example.TaskKey' }, capabilities: {},
  types: {
    Id: { kind: 'nominal', base: 'String' },
    TaskFacts: { kind: 'record', fields: { completed: 'Boolean' } },
    ReviewResult: { kind: 'record', fields: { visible: 'Boolean', section: 'String', reason: 'String' } },
  },
  entrypoints: { [entrypoint]: {
    trigger: 'REQUEST', placement: 'ON_READ', input: 'TaskFacts', output: 'ReviewResult', effectGrant: 0,
    event: { idType: 'Id', sourceType: 'Id' }, consumer: { id: 'example.taskReview', kind: 'EVALUATION', version: '1' },
  } },
}));
const section = [{ id: 'matches', label: 'Matches' }];
const declarations = { collation: 'utf16-code-unit', groups: ['project'],
  sort: { plannedDay: 'text', completedAt: 'integer', title: 'text' }, maxPerGroup: 20 };
const sort = (field, direction = 'asc') => ({ field, direction, missing: 'last' });

async function prepareReview(compiler, boundModel, completed) {
  const source = Buffer.from(json({
    language: 'keir/3', name: completed ? 'completed-tasks' : 'open-tasks', entrypoint,
    domain: { ...domain, fingerprint: digest(modelBytes) },
    steps: [{ id: 'include', let: { cel: completed ? 'input.completed' : '!input.completed' } }],
    return: { record: {
      visible: { cel: 'include' },
      section: { cel: 'include ? "matches" : ""' },
      reason: { cel: completed ? 'include ? "Completed" : ""' : 'include ? "Open" : ""' },
    } },
  }));
  const { artifact, diagnostics } = await compiler.compile(source);
  assert.deepEqual(diagnostics, []);
  assert.ok(artifact);
  const { prepared, diagnostic } = prepareProgram(artifact, boundModel);
  assert.equal(diagnostic, null);
  return prepared;
}

function review(pages, projects, archivedProjects, kind, program, complete = true) {
  const records = pages.flat().filter(task =>
    projects.has(task.projectId) && (!task.archived || archivedProjects.has(task.projectId)));
  const completed = kind === 'completed';
  return evaluateReviewCollection({ snapshot: { records, complete }, maxRecords: 30, sections: section, declarations, collection: {
    groupBy: 'project',
    order: [completed ? sort('completedAt', 'desc') : sort('plannedDay'), sort('title')],
    limit: completed ? 10 : null,
  }, deadline: { clock: { nowMs: () => 0 }, expiresAtMs: 1000 }, authorize() {}, assertCurrent() {},
  async evaluate({ id, projectId, plannedDay, completedAt, title, archived }, deadline) {
    assert.ok(projects.has(projectId) && (!archived || archivedProjects.has(projectId)));
    const outcome = await invokeProgram(program, { completed: completedAt !== null }, {
      event: { id, source: id }, requestKey: {}, bindings: {}, deadline,
    });
    assert.equal(outcome.classification, 'COMPLETED');
    assert.deepEqual(outcome.effects, []);
    if (!outcome.result.visible) {
      assert.deepEqual(outcome.result, { visible: false, section: '', reason: '' });
      return { state: 'HIDDEN' };
    }
    return { state: 'SHOWN', sectionId: outcome.result.section, reason: outcome.result.reason,
      group: { id: projectId, label: projects.get(projectId) }, keys: { plannedDay, completedAt, title } };
  } });
}

test('planned days override due dates and accessible archive rows participate before cutoff', async () => {
  const { boundModel, diagnostic } = bindModel(modelBytes, {});
  assert.equal(diagnostic, null);
  const compiler = createCompiler({ modelBytes });
  const openRule = await prepareReview(compiler, boundModel, false);
  const completedRule = await prepareReview(compiler, boundModel, true);
  const projects = new Map([['a', 'Work'], ['b', 'Work']]);
  const archived = new Set(['a']);
  const current = [
    { id: 'earlier-plan', projectId: 'a', title: 'Z', plannedDay: '2027-01-04', dueAt: '2027-02-01', completedAt: null },
    { id: 'later-plan', projectId: 'a', title: 'A', plannedDay: '2027-01-05', dueAt: '2027-01-01', completedAt: null },
    { id: 'no-plan', projectId: 'a', title: 'B', plannedDay: null, dueAt: '2027-01-01', completedAt: null },
    ...Array.from({ length: 11 }, (_, i) => ({ id: `a${i}`, title: 'Equal', projectId: 'a', completedAt: i })),
    ...['b3', 'b1', 'b2'].map(id => ({ id, title: 'Equal', projectId: 'b', completedAt: 20 })),
  ];
  const archive = [
    { id: 'archived-winner', title: 'Archived', projectId: 'a', completedAt: 21, archived: true },
    { id: 'inaccessible', title: 'Archive without access', projectId: 'b', completedAt: 99, archived: true },
    { ...current[4] },
  ];
  const planned = await review([current, archive], projects, archived, 'open', openRule);
  assert.deepEqual(planned.groups[0].shown, ['earlier-plan', 'later-plan', 'no-plan']);
  const expected = { groups: [
    { id: 'a', matched: 12, shown: ['archived-winner', 'a10', 'a9', 'a8', 'a7', 'a6', 'a5', 'a4', 'a3', 'a2'] },
    { id: 'b', matched: 3, shown: ['b1', 'b2', 'b3'] },
  ], hidden: 3, belowCutoff: 2 };
  for (const pages of [[current, archive], [archive, [...current].reverse()]]) {
    const result = await review(pages, projects, archived, 'completed', completedRule);
    assert.equal(result.scanned, 18);
    assert.deepEqual(result.groups.map(({ matched, displayed }) => [matched, displayed]), [[12, 10], [3, 3]]);
    assert.equal(checkCollectionExample(expected, result), 'PASS');
    assert.equal(result.byId.has('inaccessible'), false);
  }
  assert.equal(checkCollectionExample(expected, await review([current, archive], projects, archived, 'completed', openRule)), 'FAIL');
  projects.set('c', 'New project');
  const newTask = { id: 'added', title: 'New completion', projectId: 'c', completedAt: 20 };
  assert.deepEqual((await review([current, archive, [newTask]], projects, archived, 'completed', completedRule)).groups.at(-1).shown, ['added']);
  assert.equal(checkCollectionExample(expected, await review([current], projects, archived, 'completed', completedRule, false)), 'INCONCLUSIVE');
  await assert.rejects(review([current, [{ ...current[4], completedAt: 30 }]], projects, archived, 'completed', completedRule),
    /conflicting collection record/);
});

test('installed authoring requires exact collection examples before saving and after reopening', async () => {
  using db = new DatabaseSync(':memory:');
  const { boundModel, diagnostic } = bindModel(modelBytes, {});
  assert.equal(diagnostic, null);
  const schema = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  const string = { type: 'string' }, boolean = { type: 'boolean' };
  const isolation = {
    initial: schema({}),
    collection: { entrypoint, fields: declarations, operation: 'review', visibleField: 'visible', reasonField: 'reason' },
    operations: [{ id: 'review', entrypoints: [entrypoint],
      input: schema({ completed: boolean, collection: schema({ keys: schema({ completedAt: { type: 'integer' } }) }) }),
      observation: schema({ visible: boolean, section: string, reason: string }),
    }],
  };
  const host = {
    id: domain.id, models: [modelBytes], isolation,
    semantics: { format: 'keir-host-semantics/1', version: 1, compatibleWith: [], incompatibleWith: [], domains: [domain],
      events: { [entrypoint]: { label: 'Review a task', when: 'On read', startedBy: 'A request', input: 'Whether the task is completed',
        result: 'Show completed tasks in one section', failure: 'No result' } },
      operations: {}, relationships: [], limits: [],
      fields: {
        [`${entrypoint}.completed`]: { label: 'completion status', values: { true: 'completed', false: 'open' } },
        [`${entrypoint}.visible`]: { label: 'shown' },
        [`${entrypoint}.section`]: { label: 'section' },
        [`${entrypoint}.reason`]: { label: 'reason' },
      },
    },
    async observeCase({ actions, caseDigest, manifestBytes, artifacts }) {
      const bundle = prepareMiniApp(manifestBytes, artifacts, { [entrypoint]: boundModel });
      const rows = [], invocations = [];
      for (const { id, args } of actions) {
        const result = await invokeProgram(bundle.hooks[entrypoint], { completed: args.completed }, {
          event: { id, source: id }, requestKey: {}, bindings: {}, deadline: { clock: { nowMs: () => 0 }, expiresAtMs: 1000 },
        });
        assert.equal(result.classification, 'COMPLETED');
        assert.deepEqual(result.effects, []);
        rows.push({ step: id, state: 'KNOWN', facts: result.result });
        invocations.push({ step: id, entrypoint });
      }
      return { caseDigest, bundleDigest: bundle.bundleDigest, rows, invocations };
    },
  };
  let correct = false;
  const view = { entrypoint, sectionField: 'section', sections: section,
    collection: { groupBy: null, order: [sort('completedAt', 'desc')], limit: 2 } };
  const actions = [['Earliest', 1, true], ['Latest', 3, true], ['Open', 99, false], ['Middle', 2, true]]
    .map(([id, completedAt, completed]) => ({
      id, operation: 'review', args: { completed, collection: { keys: { completedAt } } },
      facts: { visible: completed, section: completed ? 'matches' : '', reason: completed ? 'Completed' : '' },
    }));
  const storage = sqliteStore(db);
  let contradictProof = false;
  const store = { ...storage, async read() {
    const state = await storage.read();
    if (contradictProof && state?.draft?.evidence)
      state.draft.evidence.cases[0].rows[0].facts.reason = 'Different reason for the task below the cutoff';
    return state;
  } };
  const config = { host, store, provider: { async complete(request) {
    const reply = { text: '', calls: [], usage: { inputTokens: 1, outputTokens: 1 } };
    if (request.toolResult) return { ...reply, text: 'The example could not be checked.' };
    const { currentContext: { base, snapshot, entries } } = JSON.parse(request.input);
    const candidate = { base, snapshot, view, agreement: { outcomes: ['Show only the latest two completions.'], exclusions: [] },
      programs: [{ model: entries[0].model.digest, entrypoint, domain, name: 'latest-completions',
        steps: [{ id: 'included', let: { cel: 'input.completed' } }],
        return: [{ name: 'visible', value: { cel: 'included' } }, { name: 'section', value: { cel: 'included ? "matches" : ""' } },
          { name: 'reason', value: { cel: 'included ? "Completed" : ""' } }] }],
      cases: [{ id: 'Cutoff', initial: {}, actions, collectionExpected: {
        groups: [{ id: 'matches', matched: 3, shown: correct ? ['Latest', 'Middle'] : ['Middle', 'Latest'] }],
        hidden: 1, belowCutoff: 1,
      } }],
    };
    return { ...reply, calls: [{ id: 'prepare', name: 'prepare_candidate', arguments: { candidate } }] };
  } } };
  const session = { actor: 'example', sessionId: 'fixture', authorize() {} };
  const studio = createAuthoring(config);
  let state = await studio.read(session);
  await assert.rejects(studio.command(session, { action: 'send', text: 'Check the wrong order', version: state.version, operationId: 'wrong' }),
    { code: 'SHARED_OFFER_INVALID', diagnostics: [{ code: 'CASE_EXPECTATIONS_INVALID', path: '/cases/0/collectionExpected' }] });
  state = await studio.read(session);
  assert.equal(state.proposal, undefined);
  correct = true;
  state = await studio.command(session, { action: 'send', text: 'Show the latest two completions', version: state.version, operationId: 'right' });
  assert.equal(state.proposal?.source.preparation, COLLECTION_PACKET_PIN);
  state = await studio.command(session, { action: 'confirm', version: state.version, operationId: 'confirm' });
  contradictProof = true;
  await assert.rejects(studio.command(session, { action: 'approve', version: state.version, operationId: 'contradict-proof' }),
    { code: 'STALE_CONTEXT' });
  contradictProof = false;
  for (const action of ['approve', 'activate']) {
    state = await studio.command(session, { action, version: state.version, operationId: action });
  }
  const reopened = createAuthoring(config);
  assert.equal((await reopened.read(session)).selection.status, 'LIVE');
  assert.deepEqual(state.active.source.cases[0].collectionExpected.groups[0].shown, ['Latest', 'Middle']);
});
