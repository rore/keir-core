import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readHostSemantics } from './host-semantics.mjs';
import { alteredPrograms, reviewLines, reviewPrograms, changedExamples } from './review.mjs';

// The inventory host: its own models and semantics document, with nothing about it in the code under test.
const read = name => JSON.parse(readFileSync(new URL(`../examples/java-host/lot-verification/${name}.json`, import.meta.url)));
const document = read('semantics');
const lots = readHostSemantics(document, ['receive', 'release'].map(name => ({ model: { digest: name }, ...read(`${name}-dcm`) })));
const bind = value => typeof value === 'object' ? value : { cel: value };
const binds = values => Object.fromEntries(Object.entries(values).map(([name, value]) => [name, bind(value)]));
const program = (model, entrypoint, steps, result) => ({ model, entrypoint, source: JSON.stringify({ steps, return: { record: binds(result) } }) });
const mark = (condition = "'customs' in input.labels && !('cleared' in input.labels)", at = 'input.receivedAt') => program('receive', 'LotReceived', [
  { id: 'due', let: { cel: condition } }, { id: 'marked', call: 'lot.mark', args: binds({ lot: 'input.lot', at }), when: 'due' }], { status: { literal: 'DONE' } });
const hold = (result = { decision: "policy.restricted ? 'DENY' : 'ALLOW'", message: "policy.restricted ? 'Wait for customs.' : ''" }) =>
  program('release', 'BeforeLotRelease', [{ id: 'policy', call: 'policy.get', args: {} }], result);
const review = (...programs) => reviewPrograms(programs, lots.entries, lots.semantics);

test('a review says when each rule acts, what it does and what follows when it does not', () => {
  assert.equal(reviewLines(review(mark(), hold())).join('\n'), `After a lot is received
  Mark the lot, when: “customs” is one of the lot's labels and “cleared” is not one of the lot's labels
    lot: the received lot; time: the time the lot was received
    If this does not happen: The lot stays in stock without a mark. The receipt is not undone.
    If this is unclear: The lot is in stock, and it may or may not be marked.
    Then, before a lot is released: The lot is not held, so this check does not stop its release.
  If this rule itself fails: The lot stays in stock. Nothing is repeated.
  Note: The labels exactly as they were received, including letter case.
Before a lot is released
  Refuses when: the lot is held
    message: “Wait for customs.”
  If this rule itself fails: The lot is not released.`);
});

test('a link is stated only when the other rule reads it', () => {
  assert.deepEqual(review(mark()).rules[0].actions[0].later, []);
  assert.equal(review(mark(), hold()).rules[0].actions[0].later.length, 1);
});

test('a changed rule reads differently', () => {
  const words = value => reviewLines(review(value)).join('\n'), original = words(mark());
  for (const changed of [mark("'customs' in input.labels"), mark("'customs' in input.labels || !('cleared' in input.labels)"),
    mark("!('customs' in input.labels) && !('cleared' in input.labels)"), mark("'custom' in input.labels && !('cleared' in input.labels)"), mark('true')])
    assert.notEqual(words(changed), original);
  assert.notEqual(words(hold()), words(hold({ decision: "policy.restricted ? 'ALLOW' : 'DENY'", message: "''" })));
  assert.equal(review(hold({ decision: "policy.restricted ? 'ALLOW' : 'DENY'", message: "''" })).rules[0].refuses.when, 'the lot is not held');
});

test('nested choices and grouped conditions keep their meaning', () => {
  const when = cel => review(mark(cel)).rules[0].actions[0].when;
  assert.deepEqual(when("('a' in input.labels || 'b' in input.labels) && 'c' in input.labels"),
    { all: [{ any: ['“a” is one of the lot\'s labels', '“b” is one of the lot\'s labels'] }, '“c” is one of the lot\'s labels'] });
  assert.deepEqual(when("!('a' in input.labels && 'b' in input.labels)"),
    { any: ['“a” is not one of the lot\'s labels', '“b” is not one of the lot\'s labels'] });
  assert.deepEqual(when("'a' in input.labels ? 'b' in input.labels : false"), { all: ['“a” is one of the lot\'s labels', '“b” is one of the lot\'s labels'] });
  assert.equal(when("'it\\'s ? DENY' in input.labels"), '“it\'s ? DENY” is one of the lot\'s labels');
});

test('a condition that repeats inside its own opposite is said once', () => {
  const when = cel => review(mark(cel)).rules[0].actions[0].when, [a, b] = ['a', 'b'].map(name => `“${name}” is one of the lot's labels`);
  assert.deepEqual(when("'a' in input.labels && !('a' in input.labels && !('b' in input.labels))"), { all: [a, b] });
  assert.deepEqual(when("'a' in input.labels || (!('a' in input.labels) && 'b' in input.labels)"), { any: [a, b] });
  assert.equal(when("'a' in input.labels && ('a' in input.labels || 'b' in input.labels)"), a);
});

test('a shorter condition always means the same as the source', () => {
  let seed = 7;
  const pick = count => (seed = seed * 48271 % 2147483647) % count, names = ['a', 'b', 'c'];
  const build = depth => {
    const kind = depth ? pick(4) : 0, name = names[pick(3)];
    if (kind === 0) return [`('${name}' in input.labels)`, labels => labels.includes(name)];
    const [left, right] = [build(depth - 1), build(depth - 1)];
    if (kind === 1) return [`(${left[0]} && ${right[0]})`, labels => left[1](labels) && right[1](labels)];
    if (kind === 2) return [`(${left[0]} || ${right[0]})`, labels => left[1](labels) || right[1](labels)];
    return [`!${left[0]}`, labels => !left[1](labels)];
  };
  const holds = (when, labels) => when.all ? when.all.every(part => holds(part, labels)) : when.any ? when.any.some(part => holds(part, labels))
    : when === 'always' ? true : when === 'never' ? false : labels.includes(when[1]) !== when.includes('is not');
  for (let count = 0; count < 3000; count++) {
    const [cel, truth] = build(4), when = review(mark(cel)).rules[0].actions[0].when;
    for (let bits = 0; bits < 8; bits++) {
      const labels = names.filter((_, at) => bits >> at & 1);
      assert.equal(holds(when, labels), truth(labels), `${cel} with ${labels}: ${JSON.stringify(when)}`);
    }
  }
});

test('what cannot be described exactly is a problem, not a guess', () => {
  const missing = structuredClone(lots.semantics);
  delete missing.fields['policy.get.restricted'];
  assert.deepEqual(reviewPrograms([mark(), hold()], lots.entries, missing).problem, { path: '/programs/1', expected: 'a description of policy.get.restricted' });
  assert.equal(review(mark('input.labels.exists(x, x == "a")')).problem.path, '/programs/0/source/steps/0');
  assert.ok(review(mark('matches(input.lot)')).problem);
  assert.equal(review(program('receive', 'BeforeLotRelease', [], {})).problem.path, '/programs/0/entrypoint');
});

test('altered copies cover every action, refusal, condition and supplied value', () => {
  const list = (...programs) => alteredPrograms(programs, lots.entries, lots.semantics).map(({ kind, index, what }) => [kind, index, what]);
  assert.deepEqual(list(mark(), hold()), [
    ['condition', 0, "“customs” is one of the lot's labels"], ['condition', 0, "“cleared” is not one of the lot's labels"],
    ['never', 0, 'Mark the lot'], ['always', 0, 'Mark the lot'],
    ['never', 1, 'Refuse: the lot is held'], ['always', 1, 'Allow: the lot is not held']]);
  const [first] = alteredPrograms([mark()], lots.entries, lots.semantics);
  assert.equal(JSON.parse(first.program.source).steps[0].let.cel, "true && !('cleared' in input.labels)");
  assert.equal(first.program.entrypoint, 'LotReceived');
});

test('an unconditional action and an unconditional refusal can each be left out', () => {
  const action = program('receive', 'LotReceived', [{ id: 'marked', call: 'lot.mark', args: binds({ lot: 'input.lot', at: 'input.receivedAt' }) }], { status: { literal: 'DONE' } });
  const [never, ...rest] = alteredPrograms([action], lots.entries, lots.semantics);
  assert.deepEqual([never.kind, JSON.parse(never.program.source).steps[1].when, JSON.parse(never.program.source).steps[0].let, rest], ['never', 'markedRuns', { literal: false }, []]);
  assert.deepEqual(alteredPrograms([hold({ decision: { literal: 'DENY' }, message: { literal: 'No.' } })], lots.entries, lots.semantics)
    .map(({ kind, program: { source } }) => [kind, JSON.parse(source).return.record.decision]), [['never', { literal: 'ALLOW' }]]);
});

test('a decision written as an earlier named value is altered there', () => {
  const named = program('release', 'BeforeLotRelease', [{ id: 'policy', call: 'policy.get', args: {} }, { id: 'verdict', let: bind("policy.restricted ? ('DENY') : 'ALLOW'") }],
    { decision: 'verdict', message: "''" });
  assert.deepEqual(alteredPrograms([named], lots.entries, lots.semantics).map(({ kind, program: { source } }) => [kind, JSON.parse(source).steps[1].let.cel]),
    [['never', "policy.restricted ? ('ALLOW') : 'ALLOW'"], ['always', "policy.restricted ? ('DENY') : 'DENY'"]]);
});

test('a revision lists each saved example that it changes or drops', () => {
  const example = (id, code, args = { count: 1, label: null }) => ({ id, initial: {}, actions: [{ id: 'Do', operation: 'items.add', args }], expected: [{ step: 'Do', facts: { code } }] });
  const saved = [example('Same', 1), example('Result', 1), example('Input', 1), example('Dropped', 1)];
  const longer = example('Input', 1, { count: 2 });
  longer.actions.push({ id: 'Then', operation: 'items.close', args: {} });
  longer.expected.push({ step: 'Then', facts: { code: 3 } });
  assert.deepEqual(changedExamples(saved, [example('Same', 1, { count: 1 }), example('Result', 2), longer, example('New', 1)]), [
    { id: 'Result', kept: true, changes: [{ step: 1, part: 'facts', name: 'code', before: 1, after: 2 }] },
    { id: 'Input', kept: true, changes: [{ step: 1, part: 'args', name: 'count', before: 1, after: 2 },
      { step: 2, added: true }] },
    { id: 'Dropped', kept: false, changes: [] },
  ]);
  assert.deepEqual(changedExamples([], saved), []);
  assert.deepEqual(changedExamples([longer], [example('Input', 1, { count: 2 })])[0].changes, [{ step: 2, removed: true }]);
  // Inside a record, only the value that differs is listed.
  const [was, is] = [{ to: 'a', at: '1' }, { to: 'a', at: '2' }].map(made => ({ ...example('Made', 1), expected: [{ step: 'Do', facts: { made } }] }));
  assert.deepEqual(changedExamples([was], [is])[0].changes, [{ step: 1, part: 'facts', name: 'made.at', before: '1', after: '2' }]);
});
