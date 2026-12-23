import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readHostSemantics } from './host-semantics.mjs';
import { alteredPrograms, reviewLines, reviewPrograms } from './review.mjs';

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
  If this rule itself fails: The lot is not released.
  Note: A lot is held once it has been marked.`);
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
