import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readHostSemantics } from './host-semantics.mjs';
import { alteredPrograms, reviewLines, reviewPrograms, changedExamples, verifyExamples } from './review.mjs';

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
  Started by: A person receiving a lot. A lot can be received once.
  Mark the lot, when: the lot's labels include “customs” and the lot's labels do not include “cleared”
    lot: the received lot; time: the time the lot was received
    If this does not happen: The lot stays in stock without a mark. The receipt is not undone.
    If this is unclear: The lot is in stock, and it may or may not be marked.
    Then, before a lot is released: The lot is not held, so this check does not stop its release.
  If this rule itself fails: The lot stays in stock. Nothing is repeated.
  Note: The labels exactly as they were received, including letter case.
Before a lot is released
  Started by: A person trying to release a lot that is in stock.
  Refuses when: the lot is held
    message: “Wait for customs.”
  If this rule itself fails: The lot is not released.`);
});

test('a link is stated only when the other rule reads it', () => {
  assert.deepEqual(review(mark()).rules[0].actions[0].later, []);
  assert.equal(review(mark(), hold()).rules[0].actions[0].later.length, 1);
});

test('membership names and operation arguments are filled once, including in example gaps', () => {
  const entries = structuredClone(lots.entries), semantics = structuredClone(lots.semantics);
  const entry = entries.find(item => item.model.digest === 'receive');
  entry.capabilities['labels.get'] = { effect: 'READ', result: 'Intake', parameters: { item: { type: 'String', binding: 'agent' } } };
  semantics.operations['labels.get'] = { label: 'Read labels' };
  semantics.fields['labels.get.labels'] = { label: 'labels', values: { a: 'first' },
    contains: { true: '{item} has {#item}', false: '{item} lacks {#item}' } };
  const source = JSON.parse(mark("'a' in found.labels && !('{item}' in found.labels)").source);
  source.steps.unshift({ id: 'found', call: 'labels.get', args: { item: { literal: '{#item}' } } });
  const programs = [{ ...mark(), source: JSON.stringify(source) }];
  const expected = ['“{#item}” has first', '“{#item}” lacks “{item}”'];
  assert.deepEqual(reviewPrograms(programs, entries, semantics).rules[0].actions[0].when, { all: expected });
  assert.deepEqual(alteredPrograms(programs, entries, semantics).filter(c => c.kind === 'condition').map(c => c.what), expected);
});

// Two events that share their operations. The host declares what a change made in one of them means for a later read.
const shared = (relationships, handler) => {
  const types = { Id: { kind: 'nominal', base: 'String' }, In: { kind: 'record', fields: { id: 'Id' } }, Got: { kind: 'record', fields: { state: 'String' } },
    Verdict: { kind: 'enum', values: ['ALLOW', 'DENY'] }, Out: { kind: 'record', fields: { decision: 'Verdict', message: 'String' } } };
  const capabilities = { 'item.get': { effect: 'READ', result: 'Got', parameters: { name: { type: 'String', binding: 'agent' } } },
    'item.set': { effect: 'WRITE', result: 'Got', parameters: { name: { type: 'String', binding: 'agent' } } } };
  const entries = ['First', 'Last', 'Check'].map(id => ({ model: { digest: id }, types, capabilities: id === 'Check' ? { 'item.get': capabilities['item.get'] } : capabilities,
    entrypoints: { [id]: { input: 'In', output: 'Out', ...(id === 'Check' && { consumer: { kind: 'DECISION' } }) } } }));
  const field = label => ({ label }), semantics = { relationships,
    events: Object.fromEntries(['First', 'Last', 'Check'].map(id => [id, { label: id, startedBy: 'A person.', failure: `${id} failed.` }])),
    operations: { 'item.get': { label: 'Read' }, 'item.set': { label: 'Set', outcomes: { NONE: 'Not set.', UNKNOWN: 'Unclear.' } } },
    fields: { 'item.set.name': field('name'), 'item.get.name': field('name'), 'item.get.state': field('state'), 'Check.message': field('message') } };
  const get = { id: 'got', call: 'item.get', args: { name: { literal: 'one' } }, ...(handler && { onError: { GONE: { record: handler } } }) };
  const set = name => ({ id: 'put', call: 'item.set', args: { name } });
  const act = (id, name = { literal: 'one' }) => program(id, id, [get, set(name)], {});
  return { act, check: program('Check', 'Check', [get], { decision: "got.state == 'held' ? 'DENY' : 'ALLOW'", message: { literal: 'Held.' } }),
    later: (...programs) => { const { rules, problem } = reviewPrograms(programs, entries, semantics); assert.equal(problem, undefined);
      return Object.fromEntries(rules.map(rule => [rule.entrypoint, rule.actions.flatMap(action => action.later.map(link => link.in))])); },
    review: (...programs) => reviewPrograms(programs, entries, semantics) };
};
const link = { from: 'item.set', to: 'item.get.state', otherwise: 'The old state.' };

test('a later action is never shown as affecting an earlier event', () => {
  const declared = shared([{ ...link, to: 'item.get', during: 'First', readDuring: 'Last' }]);
  const ambiguous = shared([{ ...link, to: 'item.get', during: 'First' }]);
  for (const host of [declared, ambiguous])
    assert.deepEqual(host.later(host.check, host.act('First'), host.act('Last')).First, host === declared ? ['Last'] : []);
  // The order of the programs in the proposal says nothing.
  for (const programs of [[declared.act('First'), declared.act('Last')], [declared.act('Last'), declared.act('First')]])
    assert.deepEqual(declared.later(...programs), { First: ['Last'], Last: [] });
  // Without a named event, an operation that several events offer proves no order.
  const silent = shared([{ ...link, to: 'item.get' }]);
  assert.deepEqual(silent.later(silent.act('First'), silent.act('Last'), silent.check), { First: [], Last: [], Check: [] });
});

test('a match is claimed only between equal fixed values', () => {
  const { act, later, check } = shared([{ ...link, during: 'First', readDuring: 'Check', match: { name: 'name' } }]);
  assert.deepEqual(later(act('First'), check).First, ['Check']);
  assert.deepEqual(later(act('First', { literal: 'two' }), check).First, []);
  assert.deepEqual(later(act('First', { cel: 'got.state' }), check).First, []);
});

test('a handled rejection is never described as letting the action continue', () => {
  const { check, review: read } = shared([], { decision: { literal: 'ALLOW' }, message: { literal: '' } });
  const result = read(check);
  assert.deepEqual(result.rules[0].handled, [{ does: 'Read', code: 'GONE' }]);
  assert.match(reviewLines(result).join('\n'), /If “Read” is rejected with GONE, the rule stops there: Check failed\./);
});

test('the numeric quote reads as numbers, with its rounding', () => {
  const quote = name => JSON.parse(readFileSync(new URL(`../examples/numeric/quote/${name}.json`, import.meta.url)));
  const [model, source] = [quote('dcm'), quote('source')], id = 'QuoteBeforeAccept', entries = [{ model: { digest: 'quote' }, ...model }];
  const words = { events: { [id]: { label: 'Before a quote is accepted', startedBy: 'A seller.', failure: 'Not accepted.' } }, operations: {}, relationships: [],
    fields: { [`${id}.subtotal`]: { label: 'the subtotal' }, [`${id}.discountRate`]: { label: 'the discount' }, [`${id}.message`]: { label: 'message' }, [`${id}.amount`]: { label: 'amount' } } };
  const read = change => { const copy = structuredClone(source); change?.(copy); const programs = [{ model: 'quote', entrypoint: id, source: JSON.stringify(copy) }];
    const result = reviewPrograms(programs, entries, words); assert.equal(result.problem, undefined, JSON.stringify(result.problem)); return reviewLines(result).join('\n'); };
  assert.match(read(), /the subtotal is at least 0/);
  assert.match(read(), /\(the subtotal \* \(1 - \(the discount when the discount is set, otherwise 0\)\), rounded to 2 decimal places to the nearest, and a half to the even digit\)/);
  const limit = cel => read(copy => { copy.steps[3].let.cel = cel; });
  assert.match(limit('amount < decimal("5")'), /is less than 5/);
  assert.match(limit('input.subtotal > decimal("5")'), /the subtotal is more than 5/);
  assert.match(limit('round(input.subtotal, 1, "DOWN") == toDecimal(3)'), /\(the subtotal, rounded to 1 decimal place toward zero\) is not 3/);
  assert.match(limit('divideRounded(input.subtotal, decimal("3"), 0, "FLOOR") <= decimal("5")'), /\(the subtotal \/ 3, rounded to 0 decimal places down\) is at most 5/);
  assert.match(read(copy => { copy.steps[0].let = { literal: '0.075', type: 'Decimal' }; }), /\(1 - 0\.075\)/);
});

test('times are compared as before and after', () => {
  const at = cel => review(mark(cel)).rules[0].actions[0].when;
  assert.equal(at("input.receivedAt < timestamp('2026-01-01T00:00:00.000Z')"), 'the time the lot was received is before “2026-01-01T00:00:00.000Z”'.replace(/[“”]/g, ''));
  assert.match(at("timestamp('2026-01-01T00:00:00.000Z') + duration('3600s') > input.receivedAt"), /^1 hour after .* is after the time the lot was received$/);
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
    { all: [{ any: ["the lot's labels include “a”", "the lot's labels include “b”"] }, "the lot's labels include “c”"] });
  assert.deepEqual(when("!('a' in input.labels && 'b' in input.labels)"),
    { any: ["the lot's labels do not include “a”", "the lot's labels do not include “b”"] });
  assert.deepEqual(when("'a' in input.labels ? 'b' in input.labels : false"), { all: ["the lot's labels include “a”", "the lot's labels include “b”"] });
  assert.equal(when("'it\\'s ? DENY' in input.labels"), "the lot's labels include “it's ? DENY”");
});

test('a condition that repeats inside its own opposite is said once', () => {
  const when = cel => review(mark(cel)).rules[0].actions[0].when, [a, b] = ['a', 'b'].map(name => `the lot's labels include “${name}”`);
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
  const holds = (when, labels) => {
    if (when.all) return when.all.every(part => holds(part, labels));
    if (when.any) return when.any.some(part => holds(part, labels));
    if (when === 'always' || when === 'never') return when === 'always';
    const [, negative, label] = /^the lot's labels (do not )?include “([abc])”$/.exec(when);
    return labels.includes(label) !== !!negative;
  };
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
    ['condition', 0, "the lot's labels include “customs”"], ['condition', 0, "the lot's labels do not include “cleared”"],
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

test('a condition has the same copies whether it has a name or is written in place', () => {
  const list = item => alteredPrograms([item], lots.entries, lots.semantics).map(({ kind, what }) => [kind, what]);
  const both = "policy.restricted && 'a' == 'b' || !policy.restricted";
  const named = program('release', 'BeforeLotRelease', [{ id: 'policy', call: 'policy.get', args: {} }, { id: 'held', let: bind(both) }], { decision: "held ? 'DENY' : 'ALLOW'", message: "''" });
  const inline = hold({ decision: `${both} ? 'DENY' : 'ALLOW'`, message: "''" });
  assert.deepEqual(list(inline), list(named));
  assert.equal(list(inline).filter(([kind]) => kind === 'condition').length, 4);
  // An argument counts too. The report of an event does not: nobody sees it.
  const args = condition => program('receive', 'LotReceived', [{ id: 'marked', call: 'lot.mark', args: binds({ lot: `${condition} ? input.lot : input.lot`, at: 'input.receivedAt' }) }],
    { status: `${condition} ? 'DONE' : 'NONE'` });
  assert.deepEqual(list(args("'a' in input.labels && 'b' in input.labels")).filter(([kind]) => kind === 'condition').map(([, what]) => what),
    ["the lot's labels include “a”", "the lot's labels include “b”"]);
  assert.deepEqual(alteredPrograms([mark(), program('receive', 'LotReceived', [{ id: 'told', let: bind("'a' in input.labels && 'b' in input.labels") },
    { id: 'marked', call: 'lot.mark', args: binds({ lot: 'input.lot', at: 'input.receivedAt' }) }], { status: "told ? 'DONE' : 'NONE'" })], lots.entries, lots.semantics)
    .filter(({ kind, index }) => index === 1 && kind === 'condition'), []);
});

test('every refusal has a copy, also one inside an earlier named value', () => {
  const verdict = (cel, inner = "'x' == 'y' ? 'DENY' : 'ALLOW'") => program('release', 'BeforeLotRelease', [{ id: 'policy', call: 'policy.get', args: {} }, { id: 'inner', let: bind(inner) }],
    { decision: cel, message: "''" });
  const kinds = item => alteredPrograms([item], lots.entries, lots.semantics).map(({ kind, what }) => `${kind} ${what}`);
  assert.deepEqual(kinds(verdict("policy.restricted ? 'DENY' : inner")).filter(text => text.startsWith('never')),
    ['never Refuse: the lot is held', 'never Refuse: the lot is not held and “x” is “y”']);
  assert.deepEqual(kinds(verdict("policy.restricted ? inner : 'ALLOW'", { literal: 'DENY' })).filter(text => text.startsWith('never')), ['never Refuse: the lot is held']);
  // A refusal that can never be reached needs no example.
  assert.deepEqual(kinds(verdict("true || policy.restricted ? 'ALLOW' : 'DENY'")).filter(text => text.startsWith('never')), []);
  assert.match(review(verdict('policy.verdict')).problem.expected, /between ALLOW and DENY/);
});

test('the only optional argument of an action gets another value of its declared type', () => {
  const entries = [{ model: { digest: 'one' }, types: { In: { kind: 'record', fields: { at: 'Timestamp' } }, Out: { kind: 'record', fields: { status: 'String' } }, Level: { kind: 'enum', values: ['low', 'high'] } },
    capabilities: { 'item.set': { effect: 'WRITE', result: 'Out', parameters: Object.fromEntries([['level', 'Level'], ['tag', 'String'], ['due', 'Timestamp']].map(([name, type]) => [name, { type, binding: 'agent', optional: true }])) } },
    entrypoints: { Saved: { input: 'In', output: 'Out' } } }];
  const words = { events: { Saved: { label: 'Saved' } }, operations: { 'item.set': { label: 'Set' } }, relationships: [],
    fields: Object.fromEntries(['level', 'tag', 'due'].map(name => [`item.set.${name}`, { label: name }])) };
  const values = args => alteredPrograms([program('one', 'Saved', [{ id: 'put', call: 'item.set', args }], { status: { literal: 'DONE' } })], entries, words)
    .filter(({ kind }) => kind === 'value').map(item => JSON.parse(item.program.source).steps[0].args);
  const level = { literal: 'low' }, tag = { literal: 'new' }, due = { cel: 'input.at' };
  assert.deepEqual([{ level }, { tag }, { due }].map(args => values(args)),
    [[{ level: { literal: 'high' } }], [{ tag: { literal: 'new (changed)' } }], [{ due: { cel: "(input.at) + duration('1s')" } }]]);
  assert.deepEqual(values({ level, tag }), [{ tag }, { level }]);
});

test('an unconditional action in a program of eight steps can still be left out', () => {
  const steps = [...Array.from({ length: 7 }, (_, at) => ({ id: `s${at}`, let: { literal: true } })), { id: 'marked', call: 'lot.mark', args: binds({ lot: 'input.lot', at: 'input.receivedAt' }) }];
  const [never] = alteredPrograms([program('receive', 'LotReceived', steps, { status: { literal: 'DONE' } })], lots.entries, lots.semantics);
  const { steps: left } = JSON.parse(never.program.source);
  assert.deepEqual([never.kind, left.length, left[7]], ['never', 8, { id: 'marked', let: { literal: false } }]);
});

test('a revision lists each saved example that it changes or drops', () => {
  const example = (id, code, args = { count: 1 }) => ({ id, initial: {}, actions: [{ id: 'Do', operation: 'items.add', args }], expected: [{ step: 'Do', facts: { code } }] });
  const saved = [example('Same', 1), example('Result', 1), example('Input', 1), example('Dropped', 1)];
  const longer = example('Input', 1, { count: 2 });
  longer.actions.push({ id: 'Then', operation: 'items.close', args: {} });
  longer.expected.push({ step: 'Then', facts: { code: 3 } });
  assert.deepEqual(changedExamples(saved, [example('Same', 1), example('Result', 2), longer, example('New', 1)]), [
    { id: 'Result', kept: true, changes: [{ step: 1, part: 'facts', name: 'code', before: 1, after: 2 }] },
    { id: 'Input', kept: true, changes: [{ step: 1, part: 'args', name: 'count', before: 1, after: 2 },
      { step: 2, added: true }] },
    { id: 'Dropped', kept: false, changes: [] },
  ]);
  assert.deepEqual(changedExamples([], saved), []);
  assert.deepEqual(changedExamples([longer], [example('Input', 1, { count: 2 })])[0].changes, [{ step: 2, removed: true }]);
  // Leaving a value out is not the same as an explicit null.
  assert.deepEqual(changedExamples([example('Input', 1)], [example('Input', 1, { count: 1, label: null })])[0].changes, [{ step: 1, part: 'args', name: 'label', after: null }]);
  assert.deepEqual(changedExamples([example('Input', 1, { count: null })], [example('Input', 1, {})])[0].changes, [{ step: 1, part: 'args', name: 'count', before: null }]);
  // Actions refer to each other by ID, so swapped IDs are a change.
  const swapped = structuredClone(longer);
  [swapped.actions[0].id, swapped.actions[1].id] = ['Then', 'Do'];
  assert.deepEqual(changedExamples([longer], [swapped])[0].changes, [{ step: 1, part: 'action', name: 'id', before: 'Do', after: 'Then' }, { step: 2, part: 'action', name: 'id', before: 'Then', after: 'Do' }]);
  // Inside a record, only the value that differs is listed.
  const [was, is] = [{ to: 'a', at: '1' }, { to: 'a', at: '2' }].map(made => ({ ...example('Made', 1), expected: [{ step: 'Do', facts: { made } }] }));
  assert.deepEqual(changedExamples([was], [is])[0].changes, [{ step: 1, part: 'facts', name: 'made.at', before: '1', after: '2' }]);
});

// Two rules and a host that only counts: `seen` lists what ran, and each test says what a copy changes.
const rules = ['Received', 'BeforeRelease'].map(entrypoint => ({ entrypoint, source: entrypoint }));
const twoCases = ['One', 'Two'].map(id => ({ id, actions: [{ id: 'Do' }], expected: [{ step: 'Do', facts: { held: true } }] }));
const copyOf = (kind, index = 0) => ({ kind, rule: rules[index].entrypoint, what: kind, index, program: { ...rules[index], source: `${kind} copy` } });
const known = (held = true) => ({ outcome: held ? { status: 'PASS' } : { status: 'FAIL', row: 0 }, rows: [{ step: 'Do', state: 'KNOWN', facts: { held } }] });
const unclear = { outcome: { status: 'INCONCLUSIVE', row: 0 }, rows: [{ step: 'Do', state: 'UNKNOWN' }] };
const ran = (...entrypoints) => ({ invocations: entrypoints.map(entrypoint => ({ step: 'Do', entrypoint })) });
async function verify(altered, answer, { cases = twoCases, ...options } = {}) {
  const seen = [], artifacts = { Received: 'a', BeforeRelease: 'b' };
  const result = await verifyExamples({ programs: rules, cases, artifacts }, altered, {
    async run({ programs, artifacts, scenario, altered }) {
      seen.push(`${altered ? programs.find(({ source }) => source.endsWith('copy')).source : 'original'} ${scenario.id}`);
      return answer({ programs, artifacts, id: scenario.id, altered });
    },
    compile: async copies => copies.map(({ program }) => `artifact of ${program.source}`), check() {}, ...options });
  return { ...result, seen };
}
const gap = (kind, checked, index) => { const { rule, what } = copyOf(kind, index); return { kind, rule, what, checked }; };

test('a gap retains the host copy ID even when it is zero', async () => {
  const { gaps } = await verify([{ ...copyOf('condition'), copyId: 0 }], () => known());
  assert.deepEqual(gaps, [{ ...gap('condition', true), copyId: 0 }]);
});

test('only a known contradiction shows that an example covers a part', async () => {
  const copies = [copyOf('condition'), copyOf('never'), copyOf('value')];
  const detected = await verify(copies, ({ altered, artifacts, id }) => {
    assert.equal(artifacts.BeforeRelease, 'b');
    return known(!(altered && artifacts.Received === 'artifact of never copy' && id === 'Two'));
  });
  assert.deepEqual([detected.status, detected.gaps], ['PASSED', [gap('condition', true), gap('value', true)]]);
  const unproved = await verify(copies, () => known());
  assert.deepEqual([unproved.status, unproved.gaps], ['UNPROVED', copies.map(({ kind }) => gap(kind, true))]);
  assert.equal((await verify([], () => ({ ...known(), outcome: { status: 'PASS', row: null } }))).status, 'PASSED', 'Java reports a null row.');
  // An unknown example does not hide a known contradiction in another one, or in another step of the same one.
  const mixed = await verify([copyOf('never')], ({ altered, id }) => !altered ? known() : id === 'One' ? unclear : known(false));
  assert.deepEqual([mixed.status, mixed.gaps], ['PASSED', []]);
  const cases = [{ id: 'One', actions: [{ id: 'Do' }, { id: 'Then' }], expected: ['Do', 'Then'].map(step => ({ step, facts: { held: true } })) }];
  const pass = { outcome: { status: 'PASS' }, rows: ['Do', 'Then'].map(step => ({ step, state: 'KNOWN', facts: { held: true } })) };
  const partly = { outcome: { status: 'FAIL', row: 0 }, rows: [{ step: 'Do', state: 'KNOWN', facts: { held: false } }, { step: 'Then', state: 'UNKNOWN' }] };
  assert.equal((await verify([copyOf('never')], ({ altered }) => altered ? partly : pass, { cases })).status, 'PASSED');
  assert.deepEqual(await verify([copyOf('never')], () => partly, { cases }), { status: 'UNAVAILABLE', at: 0, seen: ['original One'] });
});

test('a copy without a usable result proves nothing, and only a missing refusal or action stops the proposal', async () => {
  const row = known(false).rows[0], unknown = unclear.rows[0];
  const malformed = [null, {}, { ...known(), rows: [] }, { ...known(false), rows: [{ ...row, step: 'Other' }] }, { ...known(false), rows: [row, row] },
    { rows: known(false).rows }, { ...known(false), outcome: { status: 'FAIL' } }, { ...known(false), outcome: { status: 'FAIL', row: 1 } }, { ...known(), outcome: { status: 'REJECT' } },
    { ...unclear, outcome: { status: 'FAIL', row: 0 } }, { ...unclear, outcome: { status: 'PASS' } }, { ...known(false), invocations: null },
    { ...known(false), ...ran('Unlisted') }, { ...known(false), invocations: [{ step: 'Other', entrypoint: 'Received' }] },
    // The outcome must be the one that the rows and the fixed facts give.
    { ...known(false), outcome: { status: 'FAIL', row: '0' } }, { ...known(), outcome: { status: 'FAIL', row: 0 } }, { ...known(false), outcome: { status: 'PASS' } }, { ...unclear, outcome: { status: 'INCONCLUSIVE', row: 1 } },
    // A row has facts exactly when it is known.
    ...[{ step: 'Do', state: 'KNOWN' }, { ...row, facts: null }, { ...row, facts: [] }, { ...row, note: '' }, { ...row, state: 'OTHER' }].map(row => ({ ...known(false), rows: [row] })),
    { ...unclear, rows: [{ ...unknown, facts: { held: false } }] }];
  const stopped = async (answer, message) => {
    for (const [kind, status] of [['never', 'UNAVAILABLE'], ['value', 'PASSED']]) {
      // The second example would detect the copy, but a copy whose check broke is not tried again.
      const result = await verify([copyOf(kind)], ({ altered, id }) => !altered ? known() : id === 'One' ? answer() : known(false));
      assert.deepEqual([result.status, result.gaps, result.seen.slice(2)], [status, [gap(kind, false)], [`${kind} copy One`]], message);
    }
  };
  for (const report of malformed) await stopped(() => report, JSON.stringify(report));
  await stopped(() => { throw new Error('Crashed.'); }, 'An error');
  const unsure = await verify([copyOf('never')], ({ altered }) => altered ? unclear : known());
  assert.deepEqual([unsure.status, unsure.gaps, unsure.seen.length], ['UNAVAILABLE', [gap('never', false)], 4]);
  for (const report of [...malformed, unclear]) assert.deepEqual(await verify([], ({ id }) => id === 'Two' ? report : known()), { status: 'UNAVAILABLE', at: 1, seen: ['original One', 'original Two'] });
  const copies = [copyOf('value'), copyOf('never')], detects = ({ altered }) => known(!altered);
  for (const compile of [async () => { throw new Error('No compiler.'); }, async () => null, async () => ['one'], async () => ['one', 'two', 'three']])
    assert.deepEqual(await verify(copies, detects, { compile }), { status: 'UNAVAILABLE', gaps: [gap('value', false), gap('never', false)], seen: ['original One', 'original Two'] });
  assert.deepEqual((await verify(copies, detects, { compile: async () => [null, 'artifact'] })).gaps, [gap('value', false)]);
  assert.equal((await verify(copies, detects, { limitMs: 0 })).status, 'UNAVAILABLE');
});

test('a result that arrives after the time limit proves nothing, and nothing more is run', async t => {
  let clock = 0;
  t.mock.method(performance, 'now', () => clock);
  for (const [first, late] of [[known(), 'One'], [known(false), 'One'], [known(), 'Two']]) {
    clock = 0;
    const result = await verify([copyOf('never'), copyOf('value')], ({ altered, id }) => {
      if (altered && id === late) clock = 100;
      return !altered ? known() : id === 'One' ? first : known(false);
    }, { limitMs: 100, workers: 1 });
    assert.deepEqual([result.status, result.gaps], ['UNAVAILABLE', [gap('never', false), gap('value', false)]]);
    assert.deepEqual(result.seen.slice(2), late === 'One' ? ['never copy One'] : ['never copy One', 'never copy Two']);
  }
  // A stop is passed on even when it comes too late.
  clock = 0;
  const stop = new Error('Stale.');
  await assert.rejects(verify([copyOf('never')], ({ altered }) => { if (altered) { clock = 100; throw stop; } return known(); }, { limitMs: 100, check(error) { if (error) throw error; } }), stop);
});

test('failed examples are reported together, before any copy is compiled', async () => {
  const compile = () => assert.fail('A copy was compiled.');
  const { status, failures } = await verify([copyOf('never')], () => known(false), { compile });
  assert.deepEqual([status, failures], ['FAILED', ['One', 'Two'].map(id => ({ id, step: 'Do', expected: { held: true }, observed: { held: false } }))]);
});

test('an example is skipped only when a record shows that the changed rule did not run', async () => {
  const copies = [copyOf('value'), copyOf('value', 1)], replayed = async records => (await verify(copies, ({ id, altered }) => ({ ...known(), ...(!altered && records[id]) }))).seen.slice(2).length;
  assert.equal(await replayed({}), 4, 'Without a record, every example runs.');
  assert.equal(await replayed({ One: ran('Received'), Two: ran('BeforeRelease') }), 2);
  assert.equal(await replayed({ One: ran(), Two: ran() }), 0, 'An empty record shows that nothing ran.');
  assert.equal(await replayed({ One: ran() }), 2);
  // Skipping everything still leaves the part unproved.
  assert.equal((await verify([copyOf('never')], () => ({ ...known(), ...ran() }))).status, 'UNPROVED');
});

test('the host can stop at any point, and other errors are only missing results', async () => {
  const stop = new Error('Stale.'), copies = [copyOf('never')];
  const check = error => { if (error === stop) throw error; };
  await assert.rejects(verify(copies, () => { throw stop; }, { check }), stop);
  await assert.rejects(verify(copies, ({ altered }) => { if (altered) throw stop; return known(); }, { check }), stop);
  await assert.rejects(verify(copies, () => known(), { check, compile: async () => { throw stop; } }), stop);
  await assert.rejects(verify(copies, () => known(), { check() { throw stop; } }), stop);
  assert.equal((await verify(copies, ({ altered }) => { if (altered) throw new Error('Crashed.'); return known(); }, { check })).status, 'UNAVAILABLE');
});
