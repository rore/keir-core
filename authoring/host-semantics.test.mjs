import assert from 'node:assert/strict';
import test from 'node:test';
import { compareSemantics } from '../authoring-sdk/identity-bytes.mjs';
import { readHostSemantics, undescribedUse } from './host-semantics.mjs';

const entries = [
  { model: { digest: 'sha256:a' }, domain: { id: 'example.first', version: '1' },
    types: { In: { kind: 'record', fields: { item: 'Id' } }, Got: { kind: 'record', fields: { flag: 'Boolean' } } },
    entrypoints: { After: { input: 'In', output: 'Out' } }, capabilities: { 'item.set': { effect: 'WRITE', result: 'Got',
      parameters: { item: { binding: 'agent', type: 'Id' }, actor: { binding: 'host', type: 'Id' } } }, 'item.get': { effect: 'READ', result: 'Got' } } },
  { model: { digest: 'sha256:b' }, domain: { id: 'example.second', version: '3' },
    types: { In: { kind: 'record', fields: { item: 'Id' } }, Got: { kind: 'record', fields: { held: 'Boolean' } } },
    entrypoints: { Before: { input: 'In', output: 'Out' } }, capabilities: { 'hold.get': { effect: 'READ', result: 'Got' } } },
];
const event = { label: 'After an item is added', failure: 'The item stays.', when: 'After it.', startedBy: 'A person.', input: 'The item.', result: 'Nothing else happens.' };
const read = { label: 'Read it', does: 'Reads it.', appliesTo: 'The item.' };
const document = () => ({ format: 'keir-host-semantics/1', version: 3, compatibleWith: [2], incompatibleWith: [1],
  domains: [{ id: 'example.first', version: '1' }, { id: 'example.second', version: '3' }],
  events: { After: { ...event }, Before: { ...event } },
  operations: { 'item.set': { ...read, outcomes: { CONFIRMED: 'It is set.', NONE: 'It is not set.', UNKNOWN: 'It may be set.' } },
    'item.get': { ...read }, 'hold.get': { ...read } },
  fields: { 'After.item': { label: 'the added item' }, 'Before.item': { label: 'the item' }, 'item.set.item': { label: 'item' },
    'item.set.flag': { label: 'the flag' }, 'item.get.flag': { label: 'the flag' },
    'hold.get.held': { label: 'whether the item is held', means: 'An item is held once it is set.', values: { true: 'the item is held', false: 'the item is not held' } } },
  relationships: [{ kind: 'visibility', from: 'item.set', to: 'hold.get.held', fact: 'held is true.', sameObject: 'The item that was set.',
    condition: 'The write was confirmed.', holds: 'From then on.', otherwise: 'The item is not held.', during: 'After' }],
  limits: ['Nothing runs later.'] });

test('a complete document leaves the whole catalog available', () => {
  const result = readHostSemantics(document(), entries);
  assert.deepEqual(result, { semantics: document(), entries, undescribed: { events: [], operations: [], fields: [] } });
});

test('membership phrases need a list and one item in each direction', () => {
  const doc = document(), catalog = structuredClone(entries);
  const contains = { true: 'includes {#item}', false: 'excludes {#item}' };
  doc.fields['After.item'] = { label: 'choices', values: { a: 'first' }, contains };
  const problem = () => readHostSemantics(doc, catalog).problem?.path;
  assert.equal(problem(), '/fields/After.item/contains');
  catalog[0].types.Choices = { kind: 'list', element: 'String', maxItems: 3 };
  catalog[0].types.In.fields.item = { type: 'Choices' };
  assert.equal(problem(), undefined);
  for (const invalid of [{ true: contains.true }, { ...contains, other: 'extra' }, { ...contains, false: '{item}' },
    { ...contains, true: '{#item} {#item}' }, null]) {
    doc.fields['After.item'].contains = invalid;
    assert.match(problem(), /^\/fields\/After.item\/contains/);
  }
  doc.fields['After.item'].contains = contains;
  catalog[1].entrypoints.After = { input: 'In' };
  assert.equal(problem(), '/fields/After.item/contains');
});

test('undescribed names and uncovered domain versions are left out, and the host is told', () => {
  const partial = document();
  delete partial.operations['item.get'];
  delete partial.events.Before;
  const result = readHostSemantics(partial, entries);
  assert.deepEqual(result.undescribed, { events: ['Before'], operations: ['item.get'], fields: [] });
  assert.deepEqual(result.entries.map(entry => [Object.keys(entry.entrypoints), Object.keys(entry.capabilities)]), [[['After'], ['item.set']]]);
  const uncovered = document();
  uncovered.domains.pop();
  assert.deepEqual(readHostSemantics(uncovered, entries).undescribed, { events: ['Before'], operations: ['hold.get'], fields: [] });
  assert.deepEqual(readHostSemantics(undefined, entries), { semantics: null, entries: [],
    undescribed: { events: ['After', 'Before'], operations: ['hold.get', 'item.get', 'item.set'], fields: [] } });
});

test('facts about something left out are left out too', () => {
  const partial = document();
  delete partial.operations['item.set'];
  const { semantics, entries: visible } = readHostSemantics(partial, entries);
  assert.deepEqual(Object.keys(visible[0].capabilities), ['item.get']);
  assert.deepEqual(semantics.relationships, []);
  assert.ok(!Object.keys(semantics.fields).some(name => name.startsWith('item.set')));
  assert.ok(Object.hasOwn(semantics.fields, 'hold.get.held'));
});

test('a relationship is left out when the event it belongs to is hidden', () => {
  const partial = document();
  // Another event still offers both ends, so only `during` tells that this link cannot happen.
  const shared = structuredClone(entries);
  shared[1].capabilities['item.set'] = structuredClone(entries[0].capabilities['item.set']);
  shared[1].types.In.fields = { item: 'Id' };
  assert.equal(readHostSemantics(partial, shared).semantics.relationships.length, 1);
  delete partial.events.After;
  const { semantics, undescribed } = readHostSemantics(partial, shared);
  assert.deepEqual([undescribed.events, semantics.relationships], [['After'], []]);
  assert.ok(Object.hasOwn(semantics.operations, 'item.set') && Object.hasOwn(semantics.fields, 'hold.get.held'));
});

test('a shared read cannot expose a relationship to a hidden or unknown event', () => {
  const partial = document(), shared = structuredClone(entries);
  shared.push({ ...shared[1], entrypoints: { Completed: shared[1].entrypoints.Before } });
  // Only Before is described. The host did not say which event reads the change.
  assert.deepEqual(readHostSemantics(partial, shared).semantics.relationships, []);
  partial.relationships[0].readDuring = 'Completed';
  assert.deepEqual(readHostSemantics(partial, shared).semantics.relationships, []);
  partial.events.Completed = event;
  assert.equal(readHostSemantics(partial, shared).semantics.relationships.length, 1);
  partial.relationships[0].readDuring = 'Missing';
  assert.equal(readHostSemantics(partial, shared).problem.path, '/relationships/0/readDuring');
});

test('a field without words is reported to the host, and the rest stays usable', () => {
  const partial = document();
  delete partial.fields['item.set.item'];
  const result = readHostSemantics(partial, entries);
  assert.deepEqual(result.undescribed, { events: [], operations: [], fields: ['item.set.item'] });
  assert.deepEqual(result.entries, entries);
});

test('a missing relationship is not reported, because no check can know it is missing', () => {
  const result = readHostSemantics({ ...document(), relationships: [] }, entries);
  assert.deepEqual(result.undescribed, { events: [], operations: [], fields: [] });
});

test('each malformed part is rejected at its path', () => {
  for (const [path, change] of [
    ['/format', value => { value.format = 'other'; }],
    ['/version', value => { value.version = 0; }],
    ['/compatibleWith', value => { value.compatibleWith = [1]; }],
    ['/compatibleWith', value => { value.compatibleWith = [3]; }],
    ['/domains/0', value => { value.domains[0].version = '2'; }],
    ['/events/Later', value => { value.events.Later = { ...event }; }],
    ['/events/After/result', value => { delete value.events.After.result; }],
    ['/operations/item.drop', value => { value.operations['item.drop'] = { ...read }; }],
    ['/operations/item.set/outcomes', value => { delete value.operations['item.set'].outcomes; }],
    ['/operations/item.set/outcomes/UNKNOWN', value => { delete value.operations['item.set'].outcomes.UNKNOWN; }],
    ['/operations/item.get', value => { value.operations['item.get'].outcomes = {}; }],
    ['/events/After/failure', value => { delete value.events.After.failure; }],
    ['/fields/item.set.actor', value => { value.fields['item.set.actor'] = { label: 'actor' }; }],
    ['/fields/After.item/label', value => { value.fields['After.item'] = {}; }],
    ['/fields/hold.get.held/values', value => { value.fields['hold.get.held'].values = {}; }],
    ['/relationships/0/otherwise', value => { delete value.relationships[0].otherwise; }],
    ['/relationships/0/during', value => { value.relationships[0].during = 'Later'; }],
    ['/relationships/0/match', value => { value.relationships[0].match = { item: 'item' }; }],
    ['/relationships/0/kind', value => { value.relationships[0].kind = 'other'; }],
    ['/relationships/0/to', value => { value.relationships[0].to = 'hold.get.gone'; }],
    ['/relationships/0/fact', value => { delete value.relationships[0].fact; }],
    ['/limits/0', value => { value.limits = [' ']; }],
    ['/', value => { value.workflow = []; }],
  ]) {
    const value = document();
    change(value);
    assert.equal(readHostSemantics(value, entries).problem?.path, path);
  }
});

test('a program cannot use an event or operation that is left out', () => {
  const program = (call, entrypoint = 'After', model = 'sha256:a') =>
    [{ model, entrypoint, source: JSON.stringify({ steps: [{ id: 'x', let: { literal: true } }, { id: 'y', call }] }) }];
  const partial = document();
  delete partial.operations['item.get'];
  const { entries: visible } = readHostSemantics(partial, entries);
  assert.equal(undescribedUse(program('item.set'), visible), null);
  assert.equal(undescribedUse(program('item.get'), visible), '/programs/0/source/steps');
  assert.equal(undescribedUse(program('item.set', 'Before'), visible), '/programs/0/entrypoint');
});

test('only the host can declare an earlier version compatible', () => {
  assert.deepEqual([3, 2, 1, 0, undefined, 4].map(saved => compareSemantics(saved, document())),
    ['SAME', 'COMPATIBLE', 'INCOMPATIBLE', 'UNKNOWN', 'UNKNOWN', 'UNKNOWN']);
  assert.equal(compareSemantics(1, null), 'UNKNOWN');
  assert.equal(compareSemantics(undefined, { ...document(), compatibleWith: [0, 2] }), 'COMPATIBLE');
});
