import assert from 'node:assert/strict';
import test from 'node:test';
import { previewEffects } from '../effect-preview.mjs';

test('effect preview isolates copies, counts observed changes and fails closed on partial results', async () => {
  const records = [{ id: 'change', tags: [] }, { id: 'present', tags: ['evidence'] }, { id: 'outside', tags: [] }];
  const input = {
    kind: 'MANUAL', maxRecords: 100, snapshot: { records: [...records, records[0]], total: 3, complete: true, sampled: false },
    deadline: { clock: { nowMs: () => 1 }, expiresAtMs: 1000 }, authorize() {}, assertCurrent() {},
    async simulate(target) {
      if (target.id === 'outside') return { state: 'EXCLUDED' };
      if (target.tags.includes('evidence')) return { state: 'UNCHANGED', before: target.tags, after: target.tags };
      const before = [...target.tags];
      target.tags.push('evidence');
      return { state: 'CHANGE', before, after: target.tags, operation: { add: 'evidence' }, effects: ['CONFIRMED'] };
    },
  };
  const report = await previewEffects(input);
  assert.equal(report.confirmable, true);
  assert.deepEqual(report.counts, { CHANGE: 1, UNCHANGED: 1, EXCLUDED: 1, INVALID: 0, FAILED: 0, UNPROCESSED: 0 });
  assert.deepEqual(records[0].tags, []);
  assert.equal((await previewEffects({ ...input, kind: 'HYPOTHETICAL_IMPORT' })).confirmable, false);
  const sample = await previewEffects({ ...input, snapshot: { records: Array.from({ length: 100 }, (_, index) =>
    ({ id: `sample-${index}`, tags: [] })), total: 10_000, complete: false, sampled: true } });
  assert.equal(sample.counts.CHANGE, 100);
  assert.equal(sample.counts.UNPROCESSED, 9900);
  assert.equal(sample.confirmable, false);
  const invalid = await previewEffects({ ...input, async simulate(target, context) {
    return target.id === 'present' ? { state: 'INVALID' } : input.simulate(target, context);
  } });
  assert.equal(invalid.counts.INVALID, 1);
  assert.equal(invalid.confirmable, false);
  const deferred = await previewEffects({ ...input, async simulate() { return { state: 'CHANGE', before: [], after: [], operation: {} }; } });
  assert.equal(deferred.counts.FAILED, 3);
  assert.equal(deferred.confirmable, false);
  for (const invalidRow of [
    { state: 'CHANGE', before: [], after: ['x'], operation: undefined },
    { state: 'UNCHANGED', before: [], after: ['x'] },
  ]) assert.equal((await previewEffects({ ...input, simulate: () => invalidRow })).counts.FAILED, 3);
  await assert.rejects(previewEffects({ ...input, authorize: () => false }), /Preview access/);
  await assert.rejects(previewEffects({ ...input, assertCurrent: () => false }), /no longer current/);
  const mutable = { records: records.slice(0, 2), total: 3, complete: true, sampled: false };
  const changing = previewEffects({ ...input, snapshot: mutable, maxRecords: 2, simulate() { assert.fail('Inconsistent coverage'); } });
  mutable.records.push(records[2]);
  await assert.rejects(changing, /coverage/);
  const replacement = { ...input.snapshot, records: structuredClone(records) };
  const immutable = previewEffects({ ...input, snapshot: replacement });
  replacement.records[0].id = 'rewritten';
  assert.equal((await immutable).rows[0].id, 'change');
  const sharedTags = [];
  const aliased = await previewEffects({ ...input, snapshot: { ...input.snapshot, total: 2,
    records: [{ id: 'a', tags: sharedTags }, { id: 'b', tags: sharedTags }] } });
  assert.equal(aliased.counts.CHANGE, 2);
  class InheritedOperation {
    state = 'CHANGE';
    before = [];
    after = ['x'];
    get operation() { return { add: 'x' }; }
  }
  const inherited = await previewEffects({ ...input, simulate: () => new InheritedOperation() });
  assert.equal(inherited.counts.FAILED, 3);
  assert.equal(inherited.confirmable, false);
  const abort = new AbortController();
  const cancelled = await previewEffects({ ...input, signal: abort.signal, async simulate() { abort.abort(); } });
  assert.equal(cancelled.stopped, 'CANCELLED');
  assert.equal(cancelled.counts.UNPROCESSED, 3);
  let now = 1;
  const expired = await previewEffects({ ...input, deadline: { clock: { nowMs: () => now }, expiresAtMs: 2 },
    async simulate() { now = 2; } });
  assert.equal(expired.stopped, 'EXPIRED');
  assert.equal(expired.confirmable, false);
  await assert.rejects(previewEffects({ ...input, assertCurrent() { throw new Error('Snapshot changed.'); } }), /Snapshot changed/);
  let allowed = true;
  await assert.rejects(previewEffects({ ...input, authorize() { if (!allowed) throw new Error('Access changed.'); },
    async simulate() { allowed = false; } }), /Access changed/);
});
