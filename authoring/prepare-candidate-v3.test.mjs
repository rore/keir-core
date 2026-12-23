import assert from 'node:assert/strict';
import test from 'node:test';
import { correctsOnly, prepareCandidateTool, readCandidate, replacesOnly } from './prepare-candidate-v3.mjs';

const record = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required, additionalProperties: false });
const isolation = {
  initial: record({ score: { type: 'string', maxLength: 8 } }),
  operations: [
    { id: 'change', input: record({ by: { type: 'string' }, note: { type: ['string', 'null'] } }, ['note']),
      observation: record({ changed: { type: 'boolean' }, effect: { enum: ['NONE', 'UPDATED'] },
        details: record({ tags: { type: 'array', maxItems: 8, items: { type: 'string', minLength: 1 } } }, []) }) },
    { id: 'clear', input: record({}), observation: record({ details: record({ tags: { type: 'array', items: { type: 'string' } } }, []) }) },
    { id: 'observe', input: true, observation: { oneOf: [record({ score: { type: 'string' } })] } },
  ],
};
const read = args => readCandidate(args, isolation);
const wire = () => ({
  snapshot: 'current', base: 'base',
  agreement: { outcomes: ['Keep the record open unless the condition is met.'], exclusions: [] },
  programs: [{ model: `sha256:${'a'.repeat(64)}`, entrypoint: 'Check.Record',
    domain: { id: 'example.records', version: '1' }, name: 'check', steps: [
      { id: 'low', let: { cel: 'input.score == "2"' } },
      { id: 'change', call: 'records.change', args: [{ name: 'note', value: { literal: 'A "quoted" note' } }], when: 'low',
        onError: [{ code: 'DENIED', record: [{ name: 'status', value: { literal: 'NO_OP' } }] }] },
      { id: 'read', call: 'records.read', args: [{ name: 'id', value: { literal: 'r1', type: 'RecordId' } }], when: null, onError: [] },
    ], return: [{ name: 'status', value: { cel: 'low ? "UPDATED" : "NO_OP"' } }] }],
  cases: [{
    id: 'ordered', initial: { score: '2' },
    actions: [
      { id: 'first', operation: 'change', args: { by: null, note: null }, facts: { changed: true, effect: 'UPDATED', details: { tags: null } } },
      { id: 'second', operation: 'observe', args: '{}', facts: '{"score":"3"}' },
      { id: 'third', operation: 'clear', args: {}, facts: { details: null } },
    ],
  }],
});

test('the structured wire writes Keir source, decodes facts and keeps ordered expectations', () => {
  const { candidate } = read({ candidate: wire() });
  assert.deepEqual(Object.keys(candidate.programs[0]), ['model', 'entrypoint', 'source']);
  assert.deepEqual(JSON.parse(candidate.programs[0].source), {
    language: 'keir/3', domain: { id: 'example.records', version: '1', fingerprint: `sha256:${'a'.repeat(64)}` },
    entrypoint: 'Check.Record', name: 'check', steps: [
      { id: 'low', let: { cel: 'input.score == "2"' } },
      { id: 'change', call: 'records.change', args: { note: { literal: 'A "quoted" note' } }, when: 'low',
        onError: { DENIED: { record: { status: { literal: 'NO_OP' } } } } },
      { id: 'read', call: 'records.read', args: { id: { literal: 'r1', type: 'RecordId' } } },
    ], return: { record: { status: { cel: 'low ? "UPDATED" : "NO_OP"' } } },
  });
  assert.deepEqual(candidate.cases, [{ id: 'ordered', initial: { score: '2' },
    actions: [{ id: 'first', operation: 'change', args: { note: null } }, { id: 'second', operation: 'observe', args: {} },
      { id: 'third', operation: 'clear', args: {} }],
    expected: [{ step: 'first', facts: { changed: true, effect: 'UPDATED', details: {} } }, { step: 'second', facts: { score: '3' } },
      { step: 'third', facts: { details: {} } }],
  }]);
});

test('an object without required fields accepts its empty choice in every position', () => {
  const optional = record({ note: { type: 'string' } }, []), scope = { initial: optional, operations: [{ id: 'note', input: optional, observation: optional }] };
  const value = wire();
  value.cases = [{ id: 'empty', initial: null, actions: [{ id: 'first', operation: 'note', args: null, facts: { note: 'kept' } }] }];
  assert.deepEqual(readCandidate({ candidate: value }, scope).candidate.cases[0],
    { id: 'empty', initial: {}, actions: [{ id: 'first', operation: 'note', args: {} }], expected: [{ step: 'first', facts: { note: 'kept' } }] });
  value.cases[0].actions[0].facts = null;
  assert.equal(readCandidate({ candidate: value }, scope).problem.expected, 'at least one expected fact');
});

test('an object declared as empty or complete cannot be sent half filled', () => {
  const details = { anyOf: [record({}), record({ note: { type: 'string' }, owner: { type: 'string' } })], description: 'What was made.' };
  const scope = { initial: record({}), operations: [{ id: 'note', input: record({}), observation: record({ details }) }] };
  const row = prepareCandidateTool(scope).parameters.properties.candidate.properties.cases.items.properties.actions.items.anyOf[0];
  assert.deepEqual(row.properties.facts.properties.details.anyOf[1].required, ['note', 'owner']);
  const facts = value => readCandidate({ candidate: { ...wire(), cases: [{ id: 'one', initial: {},
    actions: [{ id: 'first', operation: 'note', args: {}, facts: { details: value } }] }] } }, scope).candidate.cases[0].expected[0].facts;
  assert.deepEqual(facts(null), { details: {} });
  assert.deepEqual(facts({ note: 'a', owner: 'b' }), { details: { note: 'a', owner: 'b' } });
});

test('each malformed part is reported at its location', () => {
  for (const [mutate, path] of [
    [value => value.target = 'foreign', '/candidate'],
    [value => delete value.cases, '/candidate/cases'],
    [value => value.agreement.outcomes = [], '/candidate/agreement/outcomes'],
    [value => value.programs[0].model = 'untrusted', '/candidate/programs/0/model'],
    [value => value.programs.push(value.programs[0]), '/candidate/programs'],
    [value => value.programs[0].source = '{}', '/candidate/programs/0'],
    [value => value.programs[0].steps = [], '/candidate/programs/0/steps'],
    [value => value.programs[0].steps[0].let = { cel: 'true', literal: true }, '/candidate/programs/0/steps/0/let'],
    [value => delete value.programs[0].steps[1].when, '/candidate/programs/0/steps/1/when'],
    [value => value.programs[0].steps[1].args.push(value.programs[0].steps[1].args[0]), '/candidate/programs/0/steps/1/args'],
    [value => value.programs[0].return[0].value = 'NO_OP', '/candidate/programs/0/return/0/value'],
    [value => value.cases[0].id = 'not-allowed', '/candidate/cases/0/id'],
    [value => value.cases[0].initial = 'A new record', '/candidate/cases/0/initial'],
    [value => value.cases[0].actions[0].operation = 'erase', '/candidate/cases/0/actions/0/operation'],
    [value => value.cases[0].actions[0].args = '{}', '/candidate/cases/0/actions/0/args'],
    [value => value.cases[0].actions[1].args = '[]', '/candidate/cases/0/actions/1/args'],
    [value => value.cases[0].actions[1].id = 'first', '/candidate/cases/0/actions'],
    [value => delete value.cases[0].actions[1].facts, '/candidate/cases/0/actions/1/facts'],
    [value => value.cases[0].actions[1].facts = '{}', '/candidate/cases/0/actions/1/facts'],
    [value => value.cases[0].actions[1].facts = '{"score":1e999}', '/candidate/cases/0/actions/1/facts'],
    [value => value.cases[0].initial = { score: '🌳'.repeat(8100) }, '/candidate/cases/0'],
    [value => value.programs[0].name = '🌳'.repeat(17000), '/candidate'],
  ]) {
    const changed = wire();
    mutate(changed);
    const { candidate, problem } = read({ candidate: changed });
    assert.equal(candidate, undefined);
    assert.equal(problem.path, path);
    assert.ok(problem.expected);
  }
  for (const args of [{}, { candidate: 'Create a task after completion.' }, { candidate: '{}' }, { candidate: wire(), scope: 'other' }])
    assert.ok(read(args).problem);
});

test('every object in the tool schema is closed, so a provider can enforce it', () => {
  const visit = schema => {
    if (schema.anyOf) return schema.anyOf.forEach(visit);
    if (schema.type === 'array') return visit(schema.items);
    if (schema.type !== 'object') return assert.ok([schema.type].flat().every(type => ['string', 'boolean', 'null'].includes(type)));
    assert.equal(schema.additionalProperties, false);
    assert.deepEqual(schema.required, Object.keys(schema.properties));
    Object.values(schema.properties).forEach(visit);
  };
  for (const declaration of [isolation, null, { initial: true, operations: [] }]) visit(prepareCandidateTool(declaration).parameters);
  const [change, , observe] = prepareCandidateTool(isolation).parameters.properties.candidate.properties.cases.items.properties.actions.items.anyOf;
  assert.deepEqual(change.properties.operation.enum, ['change']);
  assert.deepEqual(change.properties.facts.properties.effect.enum, ['NONE', 'UPDATED']);
  assert.equal(observe.properties.facts.type, 'string');
});

test('a correction may change only the reported place', () => {
  const before = { candidate: wire() }, change = mutate => {
    const after = structuredClone(before);
    mutate(after.candidate);
    return after;
  };
  const program = change(value => value.programs[0].steps[0].let.cel = 'true'), scenario = change(value => value.cases[0].initial.score = '4');
  assert.ok(correctsOnly('/programs/0/source/steps/0/let', before, program));
  assert.ok(correctsOnly('/candidate/cases/0/initial', before, scenario));
  for (const [field, value] of [['entrypoint', 'Check.Other'], ['model', `sha256:${'b'.repeat(64)}`]]) {
    const swapped = change(candidate => candidate.programs[0][field] = value);
    assert.ok(!correctsOnly('/programs/0/source/return', before, swapped));
    assert.ok(correctsOnly(`/candidate/programs/0/${field}`, before, swapped));
  }
  // Another step, another argument, the result or the name of the same program is outside the reported place.
  const step = '/programs/0/source/steps/1';
  const note = change(value => { value.programs[0].steps[1].args[0].value.literal = 'Another note'; });
  const status = change(value => { value.programs[0].return[0].value = { literal: 'NO_OP' }; });
  const handler = change(value => { value.programs[0].steps[1].onError[0].record[0].value.literal = 'UPDATED'; });
  const added = change(value => { value.programs[0].steps[1].args.push({ name: 'by', value: { literal: 'me' } }); });
  for (const [path, allowed, ...others] of [
    ['/programs/0/source/steps/0/let/cel', program, note, status, handler],
    [`${step}/args`, note, program, status, handler], [`${step}/args/note/literal`, note, program, added], ['/candidate/programs/0/steps/1/args/0/value', note, added],
    [`${step}/args/by`, added, note], [`${step}/onError/DENIED/record/status`, handler, note, status],
    ['/programs/0/source/return/record', status, program, note], ['/programs/0/source/return/record/status', status, program], ['/programs/0/source/return/status', status, program],
  ]) {
    assert.ok(correctsOnly(path, before, allowed), path);
    for (const other of others) assert.ok(!correctsOnly(path, before, other), path);
  }
  const expression = change(value => { value.programs[0].steps[1].args[0].value = { cel: 'input.score' }; });
  for (const path of [`${step}/args/note/literal`, '/candidate/programs/0/steps/1/args/0/value/literal'])
    assert.ok(!correctsOnly(path, before, expression));
  assert.ok(!correctsOnly(`${step}/onError/DENIED`, before, handler));
  // A whole program, its list of steps or a whole case is not a place that one mechanical correction can fix.
  for (const path of ['/programs', '/programs/0', '/programs/0/source', '/programs/0/source/steps', '/candidate/programs/0/steps', step])
    for (const other of [program, note, status, before]) assert.ok(!correctsOnly(path, before, other), path);
  for (const path of ['/candidate/cases/0', '/cases/0/actions', '/cases/0/actions/0']) assert.ok(!correctsOnly(path, before, scenario), path);
  assert.ok(!correctsOnly('/programs/0/source', before, scenario));
  assert.ok(!correctsOnly('/candidate/cases/0', before, program));
  for (const path of ['/candidate', '/', '/base', '/programs/1/source', '/cases'])
    assert.ok(!correctsOnly(path, before, before));
  assert.ok(!correctsOnly('/programs/0/source', before, change(value => value.agreement.exclusions.push('Only on Mondays.'))));
});

test('a record diagnostic cannot authorize a change to an unrelated decision', () => {
  const before = { candidate: wire() };
  before.candidate.programs[0].return = [{ name: 'decision', value: { literal: 'DENY' } }, { name: 'message', value: { cel: "'missing quote" } }];
  const after = structuredClone(before);
  after.candidate.programs[0].return[1].value.cel += "'";
  const path = '/programs/0/source/return/record';
  assert.ok(!correctsOnly(path, before, before));
  assert.ok(correctsOnly(`${path}/message`, before, after));
  after.candidate.programs[0].return[0].value.literal = 'ALLOW';
  assert.ok(!correctsOnly(path, before, after));
  assert.ok(!correctsOnly(`${path}/message`, before, after));
});

test('an unavailable operation cannot justify dropping an example or changing its action', () => {
  const one = wire(), before = { candidate: { ...one, cases: [one.cases[0], { ...one.cases[0], id: 'other' }] } };
  const left = keep => ({ candidate: { ...structuredClone(before.candidate), cases: structuredClone(keep.map(at => before.candidate.cases[at])) } });
  assert.ok(!correctsOnly('/cases/1/actions/0/operation', before, left([0])));
  const changed = left([0, 1]);
  changed.candidate.cases[1].actions[0].operation = 'clear';
  assert.ok(!correctsOnly('/cases/1/actions/0/operation', before, changed));
  assert.ok(!correctsOnly('/cases/1/actions/0/operation', before, left([1])));
  assert.ok(!correctsOnly('/cases/1/actions/0/args', before, left([0])));
  const only = { candidate: left([0]).candidate };
  assert.ok(!correctsOnly('/cases/0/actions/0/operation', only, left([])));
});

test('a named example of a saved version may be replaced in its place, and nothing else', () => {
  const one = wire(), before = { candidate: { ...one, cases: [one.cases[0], { ...wire().cases[0], id: 'other' }] } };
  const change = mutate => { const after = structuredClone(before); mutate(after.candidate); return after; };
  const replaced = change(value => { value.cases[1].actions[0].facts = { changed: false }; });
  assert.ok(replacesOnly(['other'], before, replaced));
  assert.ok(!replacesOnly(['ordered'], before, replaced));
  for (const mutate of [value => value.cases.pop(), value => value.cases.reverse(), value => { value.cases[1].id = 'renamed'; },
    value => { value.programs[0].name = 'renamed'; }, value => value.agreement.exclusions.push('Only on Mondays.')])
    assert.ok(!replacesOnly(['other'], before, change(mutate)));
});

test('a correction never changes an expected result that was already given', () => {
  const before = { candidate: wire() }, change = mutate => {
    const after = structuredClone(before);
    mutate(after.candidate);
    return after;
  };
  const facts = change(value => { const [action] = value.cases[0].actions; action.facts = { ...action.facts, extra: 'changed' }; });
  assert.ok(!correctsOnly('/cases/0/actions/0/args', before, facts));
  assert.ok(!correctsOnly('/candidate/cases/0/actions/0/facts/extra', before, facts));
  assert.ok(!correctsOnly('/cases/0/expected/0/facts', before, facts));
  assert.ok(!correctsOnly('/cases/0/expected/0/facts/effect', before, facts));
  assert.ok(!correctsOnly('/cases/0/expected/1/facts', before, facts));
  assert.ok(!correctsOnly('/cases/0/actions/0/args', before, change(value => { value.cases[0].actions.push(value.cases[0].actions[0]); })));
  const more = change(value => { value.cases.push({ ...value.cases[0], id: 'another' }); });
  assert.ok(correctsOnly('/cases', before, more));
  assert.ok(!correctsOnly('/programs', before, more));
  assert.ok(!correctsOnly('/cases', { candidate: more.candidate }, before));
  assert.ok(!correctsOnly('/cases', before, change(value => { value.cases.push(value.cases[0]); value.cases[0] = facts.candidate.cases[0]; })));
  const sources = change(value => { for (const program of value.programs) program.name = 'other'; });
  assert.ok(!correctsOnly('/programs', before, sources));
  assert.ok(!correctsOnly('/cases', before, sources));
  assert.ok(!correctsOnly('/programs', before, change(value => { value.programs[0].entrypoint = 'Check.Other'; })));
});

test('a program can name only a published model and entrypoint', () => {
  const entries = [{ model: { digest: 'sha256:b' }, entrypoints: { Second: {} } }, { model: { digest: 'sha256:a' }, entrypoints: { First: {}, Second: {} } }];
  const program = value => prepareCandidateTool(isolation, value).parameters.properties.candidate.properties.programs.items.properties;
  assert.deepEqual(program(entries).model.enum, ['sha256:a', 'sha256:b']);
  assert.deepEqual(program(entries).entrypoint.enum, ['First', 'Second']);
  assert.equal(Object.hasOwn(program([]).model, 'enum'), false);
});

test('offers only the current snapshot and base, so neither can be miscopied', () => {
  const candidate = context => prepareCandidateTool(isolation, [], context).parameters.properties.candidate.properties;
  const offered = candidate({ snapshot: 'catalog-1', base: 'sha256:base' });
  assert.deepEqual([offered.snapshot.enum, offered.base.enum], [['catalog-1'], ['sha256:base']]);
  assert.deepEqual([candidate().snapshot.enum, candidate().base.enum], [undefined, undefined]);
});
