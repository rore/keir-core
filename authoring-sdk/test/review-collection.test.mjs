import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkCollectionExample, checkCollectionRows, evaluateReviewCollection, projectReviewCollection, validCollection } from '../review-collection.mjs';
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
