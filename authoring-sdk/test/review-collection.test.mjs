import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkCollectionExample, checkCollectionRows, evaluateReviewCollection, projectReviewCollection, validCollection,
  validCollectionOutputs } from '../review-collection.mjs';
import { compareReviewCollections } from '../review-comparison.mjs';

const sections = [{ id: 'results', label: 'Results' }];
const declarations = { collation: 'utf16-code-unit', groups: ['bucket'],
  sort: { time: 'integer', title: 'text', rank: 'integer' }, maxPerGroup: 20 };
const sort = (field, direction = 'asc', missing = 'last') => ({ field, direction, missing });
const row = (id, group, time, title = 'Same title', rank = 0) => ({
  id, state: 'SHOWN', sectionId: 'results', reason: 'Matched',
  group: { id: group, label: 'Same label' }, keys: { time, title, rank },
});
const project = (rows, collection, complete = true) =>
  projectReviewCollection({ rows, collection, declarations, sections, complete });

test('group by ID, sort all matches before limiting, and report incomplete results', () => {
  const collection = { groupBy: 'bucket', order: [sort('time', 'desc'), sort('title')], limit: 10 };
  const rows = [
    ...Array.from({ length: 12 }, (_, i) => row(`a${String(i).padStart(2, '0')}`, 'a', i)),
    row('b2', 'b', 1), row('b1', 'b', 1), row('b3', 'b', null),
  ];
  const expected = [
    { id: 'a', label: 'Same label', matched: 12, displayed: 10,
      shown: ['a11', 'a10', 'a09', 'a08', 'a07', 'a06', 'a05', 'a04', 'a03', 'a02'] },
    { id: 'b', label: 'Same label', matched: 3, displayed: 3, shown: ['b1', 'b2', 'b3'] },
  ];
  const expectedExample = { groups: expected.map(({ id, matched, shown }) => ({ id, matched, shown })), hidden: 1, belowCutoff: 2 };
  for (const input of [rows, [...rows].reverse()]) {
    const observed = project([...input, { id: 'hidden', state: 'HIDDEN' }], collection);
    const { byId, groups, reasons, ...counts } = observed;
    assert.deepEqual(groups, expected);
    assert.deepEqual(counts, { groupBy: 'bucket', definitive: true, scanned: 16, hidden: 1, failed: 0, unprocessed: 0,
      matched: 15, displayed: 13, belowCutoff: 2 });
    assert.equal(byId.get('a01'), 'BELOW_CUTOFF');
    assert.equal(byId.get('hidden'), 'HIDDEN');
    assert.equal(reasons.get('a11'), 'Matched');
    assert.equal(reasons.has('hidden'), false);
    assert.equal(checkCollectionExample(expectedExample, observed), 'PASS');
    assert.equal(checkCollectionExample(expectedExample, { ...observed, definitive: false }), 'INCONCLUSIVE');
    assert.equal(checkCollectionExample({ ...expectedExample, groups: [...expectedExample.groups].reverse() }, observed), 'FAIL');
    assert.equal(checkCollectionExample({ ...expectedExample, belowCutoff: 0 }, observed), 'FAIL');
  }
  for (const state of ['FAILED', 'UNPROCESSED']) {
    assert.equal(project([...rows, { id: 'possible-winner', state }], collection).definitive, false);
  }
  assert.equal(project(rows, collection, false).definitive, false);
  assert.throws(() => project([...rows, rows[0]], collection), /repeated review row ID/);
});

test('collection proof checks recorded outcomes against independent membership, order and counts', () => {
  const view = { sections, sectionField: 'section', collection: { groupBy: 'bucket', order: [sort('time')], limit: 2 } };
  const declaration = { fields: declarations, operation: 'review', visibleField: 'visible', reasonField: 'reason' };
  const actions = [row('Late', 'a', 30), row('First', 'a', 10), row('Hidden', 'a', 5), row('Second', 'a', 20)]
    .map(({ id, group, keys }) => ({ id, operation: 'review', args: { collection: { group, keys } } }));
  const scenario = { actions, collectionExpected: {
    groups: [{ id: 'a', matched: 3, shown: ['First', 'Second'] }], hidden: 1, belowCutoff: 1,
  } };
  const rows = actions.map(({ id: step }) => ({ step, state: 'KNOWN',
    facts: step === 'Hidden' ? { visible: false, section: '', reason: '' } : { visible: true, section: 'results', reason: 'Matched' },
  }));
  const check = (example, observations = rows) => checkCollectionRows(view, declaration, example, observations);
  assert.equal(check(scenario), 'PASS');
  assert.equal(check({ ...scenario, collectionExpected: {
    ...scenario.collectionExpected, groups: [{ id: 'a', matched: 3, shown: ['Second', 'First'] }],
  } }), 'FAIL');
  assert.equal(check(scenario, [rows[0], { step: 'First', state: 'UNKNOWN' }, ...rows.slice(2)]), 'INCONCLUSIVE');
  assert.equal(check(scenario, [rows[1], rows[0], ...rows.slice(2)]), 'INCONCLUSIVE');
  assert.equal(check({ actions }), 'INCONCLUSIVE');
});

test('fixed sections use rank then actual time with missing values last, and reject undeclared ordering', () => {
  const collection = { groupBy: null, order: [sort('rank'), sort('time')], limit: null };
  const rows = [
    row('low', 'unused', 1, 'A', 2), row('undated', 'unused', null),
    row('late', 'unused', 2), row('normal', 'unused', 1, 'A', 1),
    row('b', 'unused', 1), row('a', 'unused', 1),
  ];
  assert.deepEqual(project(rows, collection).groups[0].shown, ['a', 'b', 'late', 'undated', 'normal', 'low']);
  assert.equal(validCollection({ ...collection, order: [sort('rank'), sort('rank', 'desc')] }, declarations, sections), false);
  assert.equal(validCollection({ ...collection, order: [sort('unknown')] }, declarations, sections), false);
  assert.equal(validCollection({ ...collection, order: Array(1) }, declarations, sections), false);
  assert.equal(validCollection({ ...collection, limit: 21 }, declarations, sections), false);
  assert.throws(() => project([row('bad', 'unused', '2027-01-01')], collection), /Invalid collection key/);
});

test('checked sort keys come only from required typed outputs in proof and projection', () => {
  const fields = { ...declarations, outputFields: { rank: 'priorityScore' } };
  const collection = { groupBy: null, order: [sort('rank', 'desc'), sort('title')], limit: 1 };
  const view = { entrypoint: 'Review', collection, sections, sectionField: 'section' };
  const declaration = { fields, operation: 'review', visibleField: 'visible', reasonField: 'reason' };
  const model = { format: 'keir-dcm/6', entrypoints: { Review: { output: 'Result', consumer: { kind: 'EVALUATION' } } },
    types: { Result: { fields: { priorityScore: 'Integer' } } } };
  assert.equal(validCollectionOutputs(view, declaration, model), true);
  assert.equal(validCollectionOutputs(view, declaration, { ...model, format: 'keir-dcm/5' }), false);
  for (const priorityScore of ['String', { type: 'Integer', optional: true }, undefined]) {
    assert.equal(validCollectionOutputs(view, declaration, { ...model,
      types: { Result: { fields: { priorityScore } } } }), false);
  }
  const source = [
    { ...row('firstByTitle', 'unused', 0, 'A'), keys: { title: 'A' }, output: { priorityScore: '9' } },
    { ...row('higherRank', 'unused', 0, 'Z'), keys: { title: 'Z' }, output: { priorityScore: '9223372036854775807' } },
  ];
  const input = { declarations: fields, collection, sections, complete: true };
  assert.deepEqual(projectReviewCollection({ ...input, rows: source }).groups[0].shown, ['higherRank']);
  for (const invalid of [
    { output: {} }, { output: { priorityScore: 1 } }, { output: { priorityScore: null } },
    { output: { priorityScore: '9223372036854775808' } }, { output: { priorityScore: '-0' } },
    { keys: { title: 'Z', rank: '9223372036854775807' } },
  ]) {
    const partial = projectReviewCollection({ ...input, rows: [source[0], { ...source[1], ...invalid }] });
    assert.equal(partial.failed, 1);
    assert.equal(partial.definitive, false);
    assert.equal(partial.byId.get('higherRank'), 'FAILED');
  }
  const scenario = {
    actions: source.map(({ id, keys }) => ({ id, operation: 'review', args: { collection: { keys } } })),
    collectionExpected: { groups: [{ id: 'results', matched: 2, shown: ['higherRank'] }], hidden: 0, belowCutoff: 1 },
  };
  const observed = source.map(({ id: step, output }) => ({ step, state: 'KNOWN',
    facts: { ...output, visible: true, section: 'results', reason: 'Matched' } }));
  assert.equal(checkCollectionRows(view, declaration, scenario, observed), 'PASS');
  assert.equal(checkCollectionRows(view, declaration, scenario, [observed[0], {
    ...observed[1], facts: { ...observed[1].facts, priorityScore: '-1' },
  }]), 'FAIL');
  scenario.actions[0].args.collection.keys.rank = 9;
  assert.equal(checkCollectionRows(view, declaration, scenario, observed), 'INCONCLUSIVE');
});

test('collection comparison distinguishes cutoff displacement from relative reorder', () => {
  const order = [sort('time')], collection = { groupBy: null, order, limit: 10 };
  const rows = Array.from({ length: 11 }, (_, i) => row(`r${i + 1}`, 'unused', i < 9 ? i : 10));
  const live = project(rows, { ...collection, order: [...order, sort('rank')] });
  const draft = project(rows, { ...collection, order: [...order, sort('rank', 'desc')] });
  // The two cutoff candidates have equal times but distinct tie-breaking ranks.
  rows[9].keys.rank = -1;
  const checkedLive = project(rows, { ...collection, order: [...order, sort('rank')] });
  const checkedDraft = project(rows, { ...collection, order: [...order, sort('rank', 'desc')] });
  assert.equal(compareReviewCollections(live, draft).counts.unchanged, 11);
  const result = compareReviewCollections(checkedLive, checkedDraft);
  assert.equal(result.counts.aboveCutoff, 1);
  assert.equal(result.counts.belowCutoff, 1);
  assert.equal(result.counts.reordered, 0);
  assert.equal(result.counts.unchanged, 9);
  assert.equal(result.rows.find(({ id }) => id === 'r11').change, 'aboveCutoff');
  const three = rows.slice(0, 3);
  const reverse = compareReviewCollections(project(three, collection), project(three, { ...collection, order: [sort('time', 'desc')] }));
  assert.equal(reverse.counts.reordered, 3);
  assert.throws(() => compareReviewCollections(live, project(three, collection)), /shared snapshot/);
});

test('collection comparison reports a net-zero match swap below the limit', () => {
  const collection = { groupBy: null, order: [sort('time')], limit: 1 };
  const winner = row('winner', 'unused', 0);
  const liveRows = [winner, row('removed', 'unused', 1), { id: 'added', state: 'HIDDEN' }];
  const draftRows = [winner, { id: 'removed', state: 'HIDDEN' }, row('added', 'unused', 2)];
  const live = project(liveRows, collection);
  const draft = project(draftRows, collection);
  for (const projection of [live, draft]) {
    assert.deepEqual(projection.groups[0].shown, ['winner']);
    assert.equal(projection.matched, 2);
    assert.equal(projection.hidden, 1);
    assert.equal(projection.belowCutoff, 1);
  }
  const result = compareReviewCollections(live, draft);
  assert.equal(result.definitive, true);
  assert.deepEqual(result.counts, {
    failed: 0, unprocessed: 0, newlyVisible: 0, newlyHidden: 0, aboveCutoff: 0, belowCutoff: 0,
    newlyMatchedBelowCutoff: 1, noLongerMatches: 1, moved: 0, reordered: 0, unchanged: 1,
  });
  assert.deepEqual(result.rows.map(({ id, change, live, draft }) => [id, change, live, draft]), [
    ['winner', 'unchanged', 'SHOWN', 'SHOWN'],
    ['removed', 'noLongerMatches', 'BELOW_CUTOFF', 'HIDDEN'],
    ['added', 'newlyMatchedBelowCutoff', 'HIDDEN', 'BELOW_CUTOFF'],
  ]);
  for (const incomplete of [
    compareReviewCollections(project(liveRows, collection, false), draft),
    compareReviewCollections(live, project(draftRows, collection, false)),
  ]) {
    assert.deepEqual(incomplete, { ...result, definitive: false });
  }
});

test('collection comparison gives failure and unprocessed states precedence around the cutoff', () => {
  const collection = { groupBy: null, order: [sort('time')], limit: 1 };
  const winner = row('winner', 'unused', 0);
  const live = project([winner, row('failed', 'unused', 1), { id: 'pending', state: 'UNPROCESSED' },
    { id: 'failedPending', state: 'FAILED' }], collection);
  const draft = project([winner, { id: 'failed', state: 'FAILED' }, row('pending', 'unused', 1),
    { id: 'failedPending', state: 'UNPROCESSED' }], collection);
  const result = compareReviewCollections(live, draft);
  assert.equal(result.definitive, false);
  assert.deepEqual(result.rows.map(({ change }) => change), ['unchanged', 'failed', 'unprocessed', 'failed']);
});

test('one authorized snapshot evaluates duplicates once and cannot disclose after revocation or expiry', async () => {
  let now = 0, allowed = true;
  const seen = [];
  const input = {
    snapshot: { records: [{ id: 'a' }, { id: 'a' }, { id: 'b' }], complete: true },
    maxRecords: 3,
    sections, declarations, collection: { groupBy: null, order: [], limit: 10 },
    authorize() { if (!allowed) throw new Error('Access changed.'); },
    assertCurrent() {},
    deadline: { clock: { nowMs: () => now }, expiresAtMs: 1000 },
    evaluate({ id }) {
      seen.push(id);
      now = 1000;
      return row(id, 'unused', 0);
    },
  };
  const incomplete = await evaluateReviewCollection(input);
  assert.deepEqual(seen, ['a']);
  assert.equal(incomplete.unprocessed, 2);
  assert.equal(incomplete.definitive, false);
  await assert.rejects(evaluateReviewCollection({ ...input, maxRecords: 2 }), /record bound/);
  await assert.rejects(evaluateReviewCollection({ ...input, assertCurrent() { throw new Error('Snapshot changed.'); } }), /Snapshot changed/);
  now = 0;
  await assert.rejects(evaluateReviewCollection({
    ...input, evaluate({ id }) { allowed = false; return row(id, 'unused', 0); },
  }), /Access changed/);
});

test('collection captures bounds, nested inputs, row IDs and observations before later callbacks change them', async () => {
  const facts = { time: 2 };
  const snapshot = { records: [{ id: 'a', facts }, { id: 'b', facts }], complete: false };
  const projection = structuredClone({ sections, declarations, collection: { groupBy: null, order: [sort('time')], limit: 2 } });
  const observed = row('untrusted', 'unused', 0);
  let allowCalls = 0;
  const result = await evaluateReviewCollection({
    ...projection, snapshot, maxRecords: 2,
    async authorize() {
      await Promise.resolve();
      if (allowCalls++ !== 0) return true;
      facts.time = 50;
      snapshot.records.push({ id: 'c' });
      snapshot.complete = true;
      projection.collection.limit = 1;
      projection.sections[0].label = 'Changed';
      projection.declarations.sort.time = 'text';
    },
    assertCurrent() {},
    deadline: { clock: { nowMs: () => 0 }, expiresAtMs: 10 },
    evaluate(record) {
      assert.equal(record.facts.time, 2);
      record.facts.time = 99;
      observed.keys.time = record.id === 'a' ? 2 : 1;
      observed.reason = record.id;
      record.id = 'renamed';
      return observed;
    },
  });
  assert.equal(result.definitive, false);
  assert.deepEqual(result.groups, [{ id: 'results', label: 'Results', matched: 2, displayed: 2, shown: ['b', 'a'] }]);
  assert.deepEqual([...result.reasons], [['a', 'a'], ['b', 'b']]);
});

test('collection rejects denial or staleness and checks the captured clock even after the last await', async () => {
  let now = 0;
  const clock = { read: () => now, nowMs() { return this.read(); } };
  const input = {
    snapshot: { records: [{ id: 'a' }], complete: true }, maxRecords: 1,
    sections, declarations, collection: { groupBy: null, order: [], limit: 1 },
    authorize() {}, assertCurrent() {},
    deadline: { clock, expiresAtMs: 10 },
    evaluate: () => row('a', 'unused', 0),
  };
  await assert.rejects(evaluateReviewCollection({ ...input, async authorize() { return false; },
    evaluate() { assert.fail('denied row evaluated'); } }), /access is unavailable/);
  await assert.rejects(evaluateReviewCollection({ ...input, async assertCurrent() { now = 10; return false; } }), /no longer current/);
  now = 0;
  let current = false;
  await assert.rejects(evaluateReviewCollection({
    ...input, async assertCurrent() { now = 10; current = true; },
    authorize: () => !current,
  }), /access is unavailable/);
  const abort = new AbortController();
  await assert.rejects(evaluateReviewCollection({
    ...input, signal: abort.signal, assertCurrent: () => abort.abort(),
  }), { name: 'AbortError' });
  for (const lateExpiry of ['freshness', 'authorization']) {
    for (const records of [input.snapshot.records, []]) {
      now = 0;
      let final = false;
      const deadline = { ...input.deadline };
      const result = await evaluateReviewCollection({
        ...input, snapshot: { records, complete: true }, deadline,
        async assertCurrent() {
          final = true;
          deadline.expiresAtMs = 100;
          deadline.clock = { nowMs: () => 0 };
          if (lateExpiry === 'freshness') now = 10;
          return true;
        },
        async authorize() { if (final && lateExpiry === 'authorization') now = 10; },
      });
      assert.equal(result.definitive, false);
      assert.equal(result.matched, records.length);
      assert.equal(result.unprocessed, 0);
    }
  }
  for (const invalid of [-1, NaN, Infinity, 0.5]) {
    now = invalid;
    await assert.rejects(evaluateReviewCollection(input), /Invalid collection clock/);
  }
  now = 1;
  await assert.rejects(evaluateReviewCollection({ ...input, deadline: { clock, expiresAtMs: -1 } }), /Invalid collection deadline/);
  await assert.rejects(evaluateReviewCollection({ ...input, assertCurrent() { now = 0; } }), /Invalid collection clock/);
  now = 1;
  await assert.rejects(evaluateReviewCollection({
    ...input, evaluate(_record, deadline) {
      now = 0;
      assert.throws(() => deadline.clock.nowMs(), /Invalid collection clock/);
      now = 1;
      return row('a', 'unused', 0);
    },
  }), /Invalid collection clock/);
  const clockFailure = new Error('Clock is unavailable');
  let failClock = false;
  await assert.rejects(evaluateReviewCollection({
    ...input, deadline: { expiresAtMs: 10, clock: { nowMs() { if (failClock) throw clockFailure; return 1; } } },
    evaluate(_record, deadline) {
      failClock = true;
      assert.throws(() => deadline.clock.nowMs(), error => error === clockFailure);
      failClock = false;
      return row('a', 'unused', 0);
    },
  }), /Invalid collection clock/);
});

test('collection never admits shared memory or records appended during synchronous capture', async () => {
  const records = [{ id: 'a', get facts() { records.push({ id: 'b' }); return {}; } }];
  const seen = [];
  const input = {
    snapshot: { records, complete: true }, maxRecords: 1,
    sections, declarations, collection: { groupBy: null, order: [], limit: 1 },
    authorize() {}, assertCurrent() {},
    deadline: { clock: { nowMs: () => 0 }, expiresAtMs: 10 },
    evaluate({ id }) { seen.push(id); return row(id, 'unused', 0); },
  };
  await assert.rejects(evaluateReviewCollection(input), /record bound/);
  assert.deepEqual(seen, []);

  const shared = new SharedArrayBuffer(8);
  for (const nested of [shared, new Map([[new Uint8Array(shared), 'data']]),
    new Set([new DataView(shared)]), new Error('nested', { cause: shared })]) {
    await assert.rejects(evaluateReviewCollection({ ...input, snapshot: { records: [{ id: 'a', nested }], complete: true } }),
      /shared memory/);
  }
  assert.deepEqual(seen, []);
  const clean = { ...input, snapshot: { records: [{ id: 'a', bytes: new Uint8Array(8) }], complete: true } };
  assert.equal((await evaluateReviewCollection(clean)).definitive, true);
  await assert.rejects(evaluateReviewCollection({ ...clean,
    evaluate: () => ({ ...row('a', 'unused', 0), output: { shared } }),
  }), /shared memory/);
});
