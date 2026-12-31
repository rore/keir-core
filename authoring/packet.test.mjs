import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { packetFiles } from './bundle.mjs';
import { alteredPrograms } from './altered-copies.mjs';
import { prepareCandidateTool, readCandidate, correctsOnly } from './candidate.mjs';
import { readHostSemantics } from './host-semantics.mjs';
import { reviewPrograms } from './review.mjs';
import { loadPreparationPacket, packetDigest, PREPARATION_PIN } from '../authoring-sdk/preparation-packet.mjs';

test('the SDK pin covers every text and the whole checker', async () => {
  const files = packetFiles();
  assert.equal(packetDigest(files), PREPARATION_PIN, 'authoring/ changed. Review the change, then update PREPARATION_PIN.');
  const guide = await loadPreparationPacket(files);
  assert.equal(guide.manifestDigest, PREPARATION_PIN);
  assert.equal(guide.prepareCandidateTool(null).name, 'prepare_candidate');
  assert.ok(guide.instructions.includes('# The Keir language'));
});

test('a missing or changed file is rejected before any of it runs', async () => {
  const files = packetFiles();
  const probe = Buffer.concat([Buffer.from('globalThis.packetRan = true;\n'), files['checker.mjs']]);
  assert.equal(await loadPreparationPacket({ ...files, 'checker.mjs': probe }), null);
  assert.equal(globalThis.packetRan, undefined);
  for (const name of Object.keys(files)) {
    assert.equal(await loadPreparationPacket({ ...files, [name]: Buffer.concat([files[name], Buffer.from(' ')]) }), null, name);
    assert.equal(await loadPreparationPacket({ ...files, [name]: undefined }), null, name);
  }
  assert.equal(await loadPreparationPacket({}), null);
  // Moving bytes from one file to another is also a change.
  const [text, language] = [files['instructions.md'], files['language.md']];
  assert.equal(await loadPreparationPacket({ ...files, 'instructions.md': Buffer.concat([text, language.subarray(0, 1)]), 'language.md': language.subarray(1) }), null);
});

const digest = `sha256:${'a'.repeat(64)}`, domain = { id: 'example.review', version: '1' };
const plain = { model: { digest }, entrypoints: { Review: { consumer: { kind: 'EVALUATION' } } } };
const model = { ...plain, params: 'Settings' };
const object = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const isolation = { initial: object({}), operations: [{ id: 'review', input: object({}), observation: object({ shown: { type: 'boolean' } }) }] };
const grouped = { ...isolation, collection: { entrypoint: 'Review', fields: {
  collation: 'utf16-code-unit', groups: ['batch'], sort: { rank: 'integer' }, maxPerGroup: 10,
} } };
const wire = { snapshot: 'current', base: 'base', view: null, agreement: { outcomes: ['Check the record.'], exclusions: [] },
  programs: [{ model: digest, entrypoint: 'Review', domain, name: 'review', steps: [{ id: 'shown', let: { cel: 'params.enabled' } }],
    return: [{ name: 'shown', value: { cel: 'shown' } }], params: { type: 'Settings', defaults: '{"enabled":true}' } }],
  cases: [{ id: 'Show', initial: {}, actions: [{ id: 'Read', operation: 'review', args: {}, facts: { shown: true } }] }] };
const withSettings = params => ({ candidate: { ...wire, programs: [{ ...wire.programs[0], params }] } });

test('only a model that declares settings gets them', () => {
  const required = entry => prepareCandidateTool(isolation, [entry]).parameters.properties.candidate.properties.programs.items.required;
  assert.ok(required(model).includes('params'));
  assert.ok(!required(plain).includes('params'));
  assert.equal(readCandidate({ candidate: wire }, isolation, [plain]).problem.path, '/candidate/programs/0/params');
  assert.ok(readCandidate(withSettings(null), isolation, [plain]).candidate);
  for (const params of [null, { type: 'Forged', defaults: '{}' }, { type: 'Settings', defaults: '[]' }])
    assert.equal(readCandidate(withSettings(params), isolation, [model]).problem.path, '/candidate/programs/0/params');
  const { candidate } = readCandidate({ candidate: wire }, isolation, [model]), source = JSON.parse(candidate.programs[0].source);
  assert.equal(source.language, 'keir/5');
  assert.deepEqual(source.params, { type: 'Settings', defaults: { enabled: true } });
  assert.deepEqual(candidate.cases[0].expected, [{ step: 'Read', facts: { shown: true } }]);
});

test('a grouped view uses only the declared fields and counts each example once', () => {
  const views = scope => prepareCandidateTool(scope, [model]).parameters.properties.candidate.properties.view.anyOf.length;
  assert.deepEqual([views(isolation), views(grouped)], [2, 3]);
  const view = { entrypoint: 'Review', sectionField: 'section', sections: [{ id: 'all', label: 'All' }] };
  const collection = { groupBy: 'batch', order: [{ field: 'rank', direction: 'desc', missing: 'last' }], limit: 10 };
  const expected = { groups: [{ id: 'b1', matched: 1, shown: ['Read'] }], hidden: 0, belowCutoff: 0 };
  const input = (view, collectionExpected = expected) => ({ candidate: { ...wire, view,
    ...(view.collection && { cases: [{ ...wire.cases[0], collectionExpected }] }) } });
  const parse = (value, scope = grouped) => readCandidate(value, scope, [model]);
  const { candidate } = parse(input({ ...view, collection }));
  assert.deepEqual([candidate.view, candidate.cases[0].collectionExpected], [{ ...view, collection }, expected]);
  assert.deepEqual(parse(input(view)).candidate.view, view);
  assert.ok(parse(input({ ...view, collection }), isolation).problem);
  for (const change of [{ groupBy: 'other' }, { limit: 11 }, { order: [...collection.order, ...collection.order] }])
    assert.equal(parse(input({ ...view, collection: { ...collection, ...change } })).problem.path, '/candidate/view/collection');
  for (const wrong of [null, { ...expected, hidden: 1 }, { ...expected, belowCutoff: 1 }, { ...expected, groups: [{ id: 'b1', matched: 1, shown: ['Unknown'] }] }])
    assert.equal(parse(input({ ...view, collection }, wrong)).problem.path, '/candidate/cases/0/collectionExpected');
  const mixed = input({ ...view, collection });
  mixed.candidate.cases.unshift({ ...wire.cases[0], id: 'Ordinary' });
  assert.equal(parse(mixed).problem.path, '/candidate/cases/0/collectionExpected');
  assert.equal(correctsOnly('/candidate/cases/0/collectionExpected', mixed, mixed), false);
});

test('text tests are described and each output is checked on its own', () => {
  const fixture = name => readFileSync(new URL(`../conformance/text/${name}`, import.meta.url), 'utf8');
  const source = fixture('text.keir.json'), id = JSON.parse(source).domain.fingerprint;
  const entries = [{ ...JSON.parse(fixture('text-dcm.json')), model: { digest: id } }], programs = [{ model: id, entrypoint: 'Review', source }];
  const semantics = { events: { Review: { label: 'Review', failure: 'No result is available.' } }, operations: {}, relationships: [],
    fields: Object.fromEntries(Object.entries({ text: 'text', needle: 'needle', 'params.terms': 'terms', 'params.mode': 'mode',
      'params.ignoreCase': 'ignore case', literal: 'Literal match', match: 'Term match',
    }).map(([key, label]) => [`Review.${key}`, { label, ...(key === 'params.ignoreCase' && { values: { true: 'case is ignored', false: 'case matters' } }) }])) };
  const result = reviewPrograms(programs, entries, semantics);
  assert.ok(!result.problem, JSON.stringify(result.problem));
  assert.deepEqual(result.rules[0].returns, [
    { label: 'Literal match', value: 'yes when text contains needle (case-sensitive substring), otherwise no' },
    { label: 'Term match', value: 'yes when text matches any term in terms using the match mode in mode, ignoring case when case is ignored, otherwise no' },
  ]);
  assert.ok(alteredPrograms(programs, entries, semantics).some(({ what, program }) =>
    what === 'Term match' && JSON.parse(program.source).return.record.match.cel === '!(matched)'));
});

const types = { Input: { fields: { open: 'Boolean', id: 'String', rank: 'Integer' } }, Output: { fields: { shown: 'Boolean' } },
  Settings: { fields: { excluded: 'Ids', enabled: 'Boolean' } }, Ids: { kind: 'list', element: 'String', maxItems: 8 } };
const entry = { model: { digest }, domain, params: 'Settings', types, capabilities: {},
  entrypoints: { Review: { input: 'Input', output: 'Output', consumer: { kind: 'EVALUATION' } } } };
const document = { format: 'keir-host-semantics/1', version: 1, compatibleWith: [], incompatibleWith: [], domains: [domain],
  events: { Review: { label: 'Review records', when: 'On read', startedBy: 'A request', input: 'Record facts', result: 'Whether to show the record', failure: 'No result' } },
  operations: {}, relationships: [], limits: [], fields: {
    'Review.open': { label: 'open', values: { true: 'record is open', false: 'record is closed' } }, 'Review.id': { label: 'record' },
    'Review.shown': { label: 'shown' }, 'Review.params.excluded': { label: 'exclusions' },
    'Review.params.enabled': { label: 'review setting', values: { true: 'review is enabled', false: 'review is disabled' } } } };
const evaluation = (steps, record) => ({ model: digest, entrypoint: 'Review', source: JSON.stringify({ steps, return: { record } }) });

test('settings are described with the words of the host', () => {
  const { entries, semantics, problem } = readHostSemantics(document, [entry]);
  assert.equal(problem, undefined);
  assert.deepEqual(entries, [entry]);
  const program = evaluation([{ id: 'visible', let: { cel: 'input.open && params.enabled' } }], { shown: { cel: 'visible' } });
  assert.equal(reviewPrograms([program], entries, semantics).rules[0].returns[0].value, 'yes when record is open and review is enabled, otherwise no');
  assert.ok(alteredPrograms([program], entries, semantics).some(copy => copy.what === 'review is enabled'));
  const { params, ...without } = entry;
  assert.ok(readHostSemantics(document, [without]).problem, 'A model without settings has no names for them.');
});

test('membership in an empty setting needs no example, and nothing else is left out', () => {
  const membership = 'input.id in params.excluded';
  for (const [steps, use] of [
    [[], `!(${membership})`],
    [[{ id: 'excluded', let: { cel: membership } }], '!excluded'],
    [[{ id: 'included', let: { cel: `!(${membership})` } }], 'included'],
  ]) {
    const program = evaluation([...steps, { id: 'visible', let: { cel: `input.open && ${use}` } }], { shown: { cel: 'visible' } });
    const copies = excluded => alteredPrograms([program], [entry], document, undefined, { excluded });
    assert.ok(copies([]).some(copy => copy.what === 'record is open'));
    assert.equal(copies(['record-1']).length, copies([]).length + 1);
  }
});

test('an Integer output is changed to another Integer, with or without settings', () => {
  const { params, ...without } = entry;
  const ranked = { ...without, types: { ...types, Output: { fields: { shown: 'Boolean', rank: 'Integer' } } } };
  const semantics = { ...document, fields: { ...document.fields, 'Review.rank': { label: 'rank' } } };
  const altered = rank => alteredPrograms([evaluation([{ id: 'show', let: { literal: true } }], { shown: { cel: 'show' }, rank })], [ranked], semantics)
    .filter(copy => copy.what === 'rank').map(copy => JSON.parse(copy.program.source).return.record.rank);
  assert.deepEqual(altered({ literal: '0', type: 'Integer' }), [{ literal: '1', type: 'Integer' }]);
  assert.deepEqual(altered({ cel: 'input.rank' }), [{ cel: '(input.rank) == 0 ? 1 : 0' }]);
});
