import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCandidate } from './prepare-candidate.mjs';

test('preparation wire preserves source and ordered expectations and rejects invalid shapes', () => {
  const candidate = {
    snapshot: 'current', base: 'base',
    agreement: { outcomes: ['Keep the record open unless the condition is met.'], exclusions: [] },
    programs: [{ model: `sha256:${'a'.repeat(64)}`, entrypoint: 'Check.Record', source: '{"name":"check"}' }],
    cases: [{
      id: 'ordered', initial: { score: '2' },
      actions: [{ id: 'first', operation: 'change', args: {} }, { id: 'second', operation: 'observe', args: {} }],
      expected: [{ step: 'first', facts: { changed: true } }, { step: 'second', facts: { score: '3' } }],
    }],
  };
  const parse = value => parseCandidate({ candidate: JSON.stringify(value) });
  assert.deepEqual(parse(candidate), candidate);

  const invalid = [
    value => value.target = 'foreign',
    value => value.agreement.outcomes = [],
    value => value.programs[0].model = 'untrusted',
    value => value.programs.push(value.programs[0]),
    value => value.cases[0].expected.reverse(),
    value => value.cases[0].expected[1].facts = {},
    value => value.cases[0].initial.padding = '🌳'.repeat(8100),
    value => value.programs[0].source = '🌳'.repeat(17000),
  ];
  for (const mutate of invalid) {
    const changed = structuredClone(candidate);
    mutate(changed);
    assert.equal(parse(changed), null);
  }

  const overflow = JSON.stringify(candidate).replace('"score":"2"', '"score":1e999');
  assert.equal(parseCandidate({ candidate: overflow }), null);
});
