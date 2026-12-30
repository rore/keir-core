import assert from 'node:assert/strict';
import test from 'node:test';
import { runReviewedEffects } from '../reviewed-effects.mjs';

test('reviewed-run coordinator stops claiming when cancelled or uncertain and settles the original intent', async () => {
  const abort = new AbortController();
  const intents = [{ key: 'first' }, { key: 'second' }, { key: 'third' }];
  const calls = [];
  let offset = 0;
  const input = {
    deadline: { clock: { nowMs: () => 1 }, expiresAtMs: 10 }, maxTargets: 3, signal: abort.signal,
    authorize() {},
    claim() { return intents[offset++]; },
    async dispatch(intent) {
      calls.push(`dispatch:${intent.key}`);
      if (intent.key === 'second') { abort.abort(); throw new Error('Lost response'); }
      return { classification: 'COMPLETED', effects: [] };
    },
    settle(intent, outcome) {
      calls.push(`settle:${intent.key}`);
      return outcome.classification === 'COMPLETED' ? 'SETTLED' : 'UNRESOLVED';
    },
  };
  assert.deepEqual(await runReviewedEffects(input), { status: 'UNRESOLVED', processed: 1 });
  assert.deepEqual(calls, ['dispatch:first', 'settle:first', 'dispatch:second', 'settle:second']);
  assert.deepEqual(await runReviewedEffects(input), { status: 'CANCELLED', processed: 0 });
  assert.deepEqual(await runReviewedEffects({ ...input, signal: undefined }), { status: 'STOPPED', processed: 1 });
  assert.deepEqual(calls.slice(-2), ['dispatch:third', 'settle:third']);
});
