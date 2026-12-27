import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareReviewRows } from '../review-comparison.mjs';

test('comparison reports one primary change without counting index drift as a reorder', () => {
  const shown = { state: 'SHOWN', sectionId: 'tags', reason: 'Missing tags', sortKey: ['Proposal'] };
  const hidden = { state: 'HIDDEN' };
  const pairs = [
    { id: 'someday', live: hidden, draft: { ...shown, sortKey: ['First'] } },
    { id: 'proposal', live: shown, draft: shown },
    { id: 'moved', live: shown, draft: { ...shown, sectionId: 'due', reason: 'No date', sortKey: ['Other'] } },
    { id: 'reordered', live: shown, draft: { ...shown, sortKey: ['Other'] } },
    { id: 'hidden', live: shown, draft: hidden },
    { id: 'failed', live: { state: 'FAILED' }, draft: shown },
    { id: 'pending', live: { state: 'UNPROCESSED' }, draft: hidden },
    { id: 'stillHidden', live: hidden, draft: hidden },
  ];
  const { counts, rows } = compareReviewRows(pairs);
  assert.deepEqual(counts, { failed: 1, unprocessed: 1, newlyVisible: 1, newlyHidden: 1, moved: 1, reordered: 1, unchanged: 2 });
  assert.deepEqual(rows.map(({ change }) => change),
    ['newlyVisible', 'unchanged', 'moved', 'reordered', 'newlyHidden', 'failed', 'unprocessed', 'unchanged']);
  assert.equal(rows[2].reasonChanged, true);
  assert.equal(rows[2].sortKeyChanged, true);
  assert.throws(() => compareReviewRows([pairs[0], pairs[0]]), TypeError);
  assert.throws(() => compareReviewRows([{ id: 'uncertain', live: hidden, draft: {} }]), TypeError);
});
