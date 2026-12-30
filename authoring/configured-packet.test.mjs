import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { configuredCandidate, configuredTool } from './configured-packet.mjs';
import { evaluationCandidate, evaluationTool } from './evaluation-packet.mjs';
import { prepareCandidateTool, readCandidate } from './prepare-candidate-v3.mjs';
import { digest } from '../authoring-sdk/identity-bytes.mjs';
import { COLLECTION_PACKET_PIN, CONFIGURED_REVIEW_PACKET_PIN, isSettingsPreparationPin, loadPreparationPacket,
  preparationPinForView, readPreparationPacket, REVIEW_TEXT_PACKET_PIN, SETTINGS_PACKET_PIN, SHARED_PACKET_PIN,
  supportsReviewText, supportsSettings } from '../authoring-sdk/preparation-packet.mjs';

test('configured authoring wire adds settings only for a published configured model', async () => {
  const digest = `sha256:${'a'.repeat(64)}`;
  const model = { model: { digest }, format: 'keir-dcm/5', params: 'Settings',
    entrypoints: { Review: { consumer: { kind: 'EVALUATION' } } } };
  const fields = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  const isolation = { initial: fields({}), operations: [{ id: 'review', input: fields({}), observation: fields({ shown: { type: 'boolean' } }) }] };
  const tool = configuredTool(evaluationTool(prepareCandidateTool));
  const wire = { snapshot: 'current', base: 'base', view: null, agreement: { outcomes: ['Check the record.'], exclusions: [] },
    programs: [{ model: digest, entrypoint: 'Review', domain: { id: 'example.review', version: '1' }, name: 'review',
      steps: [{ id: 'shown', let: { cel: 'params.enabled' } }],
      return: [{ name: 'shown', value: { cel: 'shown' } }],
      params: { type: 'Settings', defaults: '{"enabled":true}' } }],
    cases: [{ id: 'Show', initial: {}, actions: [{ id: 'Read', operation: 'review', args: {}, facts: { shown: true } }] }] };
  const parse = configuredCandidate(evaluationCandidate(readCandidate));
  const legacy = { ...model, format: 'keir-dcm/4' };
  const shape = entry => tool(isolation, [entry]).parameters.properties.candidate.properties.programs.items;

  assert.ok(shape(model).required.includes('params'));
  assert.ok(!shape(legacy).required.includes('params'));
  assert.ok(parse({ candidate: wire }, isolation, [legacy]).problem);
  const { candidate } = parse({ candidate: wire }, isolation, [model]);
  const [program] = candidate.programs;
  const source = JSON.parse(program.source);
  assert.equal(source.language, 'keir/4');
  assert.deepEqual(source.params, { type: 'Settings', defaults: { enabled: true } });
  assert.deepEqual(candidate.cases[0].expected, [{ step: 'Read', facts: { shown: true } }]);

  const root = fileURLToPath(new URL('../', import.meta.url));
  const options = { settings: true, shared: true, collection: true };
  const bytes = await readPreparationPacket(root, options);
  const packet = await loadPreparationPacket(bytes, options);
  const retained = await loadPreparationPacket(bytes, { shared: true });
  assert.equal(packet.manifestDigest, COLLECTION_PACKET_PIN);
  assert.equal(retained.manifestDigest, SHARED_PACKET_PIN);
  assert.equal(await loadPreparationPacket({ ...bytes, collectionTools: Buffer.from('changed') }, options), null);
  assert.equal(await loadPreparationPacket({ ...bytes, collectionManifest: undefined }, options), null);
  const scoped = { ...isolation, collection: { entrypoint: 'Review', fields: {
    collation: 'utf16-code-unit', groups: ['batch'], sort: { rank: 'integer' }, maxPerGroup: 10,
  } } };
  const shapeView = (guide, scope) => guide.prepareCandidateTool(scope, [model]).parameters.properties.candidate.properties.view;
  assert.deepEqual(shapeView(packet, isolation), shapeView(retained, scoped));
  assert.equal(shapeView(packet, scoped).anyOf.length, 3);
  const view = { entrypoint: 'Review', sectionField: 'section', sections: [{ id: 'all', label: 'All' }] };
  const collection = { groupBy: 'batch', order: [{ field: 'rank', direction: 'desc', missing: 'last' }], limit: 10 };
  const witness = { groups: [{ id: 'b1', matched: 1, shown: ['Read'] }], hidden: 0, belowCutoff: 0 };
  const input = (view, collectionExpected = witness) => ({ candidate: { ...wire, view,
    ...(view.collection && { cases: [{ ...wire.cases[0], collectionExpected }] }),
  } });
  const projected = packet.readCandidate(input({ ...view, collection }), scoped, [model]);
  const ordinary = retained.readCandidate(input(view), scoped, [model]).candidate;
  assert.deepEqual(projected.candidate, { ...ordinary, view: { ...view, collection },
    cases: [{ ...ordinary.cases[0], collectionExpected: witness }] });
  assert.deepEqual(packet.readCandidate(input(view), scoped, [model]), retained.readCandidate(input(view), scoped, [model]));
  const successorOptions = { ...options, collection: 'v11' };
  const successorBytes = await readPreparationPacket(root, successorOptions);
  const successor = await loadPreparationPacket(successorBytes, successorOptions);
  assert.equal(preparationPinForView(successor, view, true), CONFIGURED_REVIEW_PACKET_PIN);
  assert.equal(preparationPinForView(successor, { ...view, collection }, true), CONFIGURED_REVIEW_PACKET_PIN);
  assert.equal(preparationPinForView(successor, view, false), SHARED_PACKET_PIN);
  assert.equal(preparationPinForView(packet, view), SHARED_PACKET_PIN);
  assert.equal(preparationPinForView(packet, { ...view, collection }), COLLECTION_PACKET_PIN);
  assert.deepEqual(successor.readCandidate(input({ ...view, collection }), scoped, [model]), projected);
  const mixed = input({ ...view, collection });
  mixed.candidate.cases.unshift({ ...wire.cases[0], id: 'Ordinary' });
  assert.equal(successor.readCandidate(mixed, scoped, [model]).problem.path, '/candidate/cases/0/collectionExpected');
  assert.equal(successor.correctsOnly('/candidate/cases/0/collectionExpected', mixed, mixed), false);
  assert.equal(await loadPreparationPacket({ ...successorBytes, configuredV11Review: Buffer.from('changed') }, successorOptions), null);
  assert.equal((await loadPreparationPacket(successorBytes, options)).manifestDigest, COLLECTION_PACKET_PIN);
  const textOptions = { ...options, collection: 'v12' };
  const textBytes = await readPreparationPacket(root, textOptions);
  const textGuide = await loadPreparationPacket(textBytes, textOptions);
  assert.equal(textGuide.manifestDigest, REVIEW_TEXT_PACKET_PIN);
  assert.ok(supportsReviewText(textGuide));
  assert.equal(preparationPinForView(textGuide, view, true), CONFIGURED_REVIEW_PACKET_PIN);
  assert.equal(preparationPinForView(textGuide, view, true, true), REVIEW_TEXT_PACKET_PIN);
  assert.deepEqual(textGuide.readCandidate(input({ ...view, collection }), scoped, [model]), projected);
  assert.equal(await loadPreparationPacket({ ...textBytes, textInstructions: Buffer.from('changed') }, textOptions), null);
  const textModel = { ...model, format: 'keir-dcm/6' };
  assert.ok(textGuide.prepareCandidateTool(scoped, [textModel]).parameters.properties.candidate.properties.programs.items.required.includes('params'));
  assert.equal(JSON.parse(textGuide.readCandidate(input(view), scoped, [textModel]).candidate.programs[0].source).language, 'keir/5');
  assert.ok(retained.readCandidate(input({ ...view, collection }), scoped, [model]).problem);
  assert.ok(packet.readCandidate(input({ ...view, collection }), isolation, [model]).problem);
  for (const change of [{ groupBy: 'other' }, { limit: 11 }, { order: [...collection.order, ...collection.order] }]) {
    assert.equal(packet.readCandidate(input({ ...view, collection: { ...collection, ...change } }), scoped, [model]).problem.path,
      '/candidate/view/collection');
  }
  for (const expected of [null, { ...witness, hidden: 1 }, { ...witness, belowCutoff: 1 },
    { ...witness, groups: [{ id: 'b1', matched: 1, shown: ['Unknown'] }] }]) {
    assert.equal(packet.readCandidate(input({ ...view, collection }, expected), scoped, [model]).problem.path,
      '/candidate/cases/0/collectionExpected');
  }
  wire.programs[0].params.type = 'Forged';
  assert.equal(parse({ candidate: wire }, isolation, [model]).problem.path, '/candidate/programs/0/params');
});

test('edition 12 describes the portable text tests and keeps independent output checks', async () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const options = { settings: true, shared: true, collection: 'v12' };
  const packet = await loadPreparationPacket(await readPreparationPacket(root, options), options);
  const fixture = name => readFile(new URL(`../conformance/keir-6/${name}`, import.meta.url), 'utf8');
  const { hostKey, ...dcm } = JSON.parse(await fixture('text-dcm.json'));
  const source = await fixture('text.keir.json');
  const model = JSON.parse(source).domain.fingerprint;
  const entries = [{ ...dcm, model: { digest: model } }];
  const programs = [{ model, entrypoint: 'Review', source }];
  const semantics = { events: { Review: { label: 'Review', failure: 'No result is available.' } }, operations: {}, relationships: [],
    fields: Object.fromEntries(Object.entries({
      text: 'text', needle: 'needle', 'params.terms': 'terms', 'params.mode': 'mode',
      'params.ignoreCase': 'ignore case', literal: 'Literal match', match: 'Term match',
    }).map(([key, label]) => [`Review.${key}`, {
      label, ...(key === 'params.ignoreCase' && { values: { true: 'case is ignored', false: 'case matters' } }),
    }])) };
  const result = packet.reviewPrograms(programs, entries, semantics);
  assert.ok(!result.problem, JSON.stringify(result.problem));
  assert.deepEqual(result.rules[0].returns, [
    { label: 'Literal match', value: 'yes when text contains needle (case-sensitive substring), otherwise no' },
    { label: 'Term match', value: 'yes when text matches any term in terms using the match mode in mode, ignoring case when case is ignored, otherwise no' },
  ]);
  assert.ok(packet.alteredPrograms(programs, entries, semantics).some(({ what, program }) =>
    what === 'Term match' && JSON.parse(program.source).return.record.match.cel === '!(matched)'));
});

test('the new checker proves both polarities of empty settings without erasing other coverage', async () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const options = { settings: true, shared: true, collection: 'v11' };
  const bytes = await readPreparationPacket(root, options);
  const successor = await loadPreparationPacket(bytes, options);
  const retained = await loadPreparationPacket(bytes, { ...options, collection: true });
  const domain = { id: 'example.review', version: '1' };
  const entry = { model: { digest: `sha256:${'a'.repeat(64)}` }, format: 'keir-dcm/5', domain, params: 'Settings',
    entrypoints: { Review: { input: 'Input', output: 'Output', consumer: { kind: 'EVALUATION' } } },
    types: { Input: { fields: { open: 'Boolean', id: 'String' } }, Output: { fields: { shown: 'Boolean' } },
      Settings: { fields: { excluded: 'Ids' } }, Ids: { kind: 'list', element: 'String', maxItems: 8 } }, capabilities: {} };
  const semantics = { events: { Review: { label: 'Review' } }, operations: {}, relationships: [],
    fields: { 'Review.open': { label: 'open', values: { true: 'open', false: 'closed' } }, 'Review.id': { label: 'record' },
      'Review.params.excluded': { label: 'exclusions' }, 'Review.shown': { label: 'shown' } } };
  const membership = 'input.id in params.excluded';
  for (const [steps, use] of [
    [[], `!(${membership})`],
    [[{ id: 'excluded', let: { cel: membership } }], '!excluded'],
    [[{ id: 'included', let: { cel: `!(${membership})` } }], 'included'],
  ]) {
    const program = { model: entry.model.digest, entrypoint: 'Review', source: JSON.stringify({
      steps: [...steps, { id: 'visible', let: { cel: `input.open && ${use}` } }],
      return: { record: { shown: { cel: 'visible' } } },
    }) };
    const copies = (packet, excluded) => packet.alteredPrograms([program], [entry], semantics, undefined, { excluded });
    const empty = copies(successor, []);
    const nonempty = copies(successor, ['record-1']);
    assert.ok(empty.some(copy => copy.what === 'open'), JSON.stringify(empty));
    assert.equal(nonempty.length, empty.length + 1, JSON.stringify(nonempty));
    assert.equal(copies(retained, []).length, empty.length + Number(use === 'included'));
  }
});

test('the pinned settings packet uses host wording for the separate settings record', async () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const bytes = await readPreparationPacket(root, { settings: true });
  const packet = await loadPreparationPacket(bytes);
  assert.equal(supportsSettings(packet), true);
  assert.equal(packet.manifestDigest, SETTINGS_PACKET_PIN);
  const previousManifest = await readFile(new URL('../docs/agents/keir-authoring-skill-v5.json', import.meta.url));
  assert.equal(isSettingsPreparationPin(digest(previousManifest)), true);
  assert.equal(await loadPreparationPacket({ ...bytes, settingsManifest: previousManifest }), null);
  assert.equal(await loadPreparationPacket({ ...bytes, evaluationV7Review: undefined }), null);
  assert.equal(await loadPreparationPacket({ ...bytes, settingsReview: Buffer.from('changed') }), null);
  const previous = await loadPreparationPacket(await readPreparationPacket(root, { evaluation: true }));
  assert.equal(supportsSettings(previous), false);
  const domain = { id: 'example.review', version: '1' };
  const entry = { model: { digest: `sha256:${'a'.repeat(64)}` }, format: 'keir-dcm/5', domain, params: 'Settings',
    entrypoints: { Review: { input: 'Input', output: 'Output', consumer: { kind: 'EVALUATION' } } },
    types: { Input: { fields: { open: 'Boolean' } }, Output: { fields: { shown: 'Boolean' } },
      Settings: { fields: { enabled: 'Boolean' } } }, capabilities: {} };
  const semantics = { format: 'keir-host-semantics/1', version: 1, compatibleWith: [], incompatibleWith: [], domains: [domain],
    events: { Review: { label: 'Review records', when: 'On read', startedBy: 'A request', input: 'Record facts',
      result: 'Whether to show the record', failure: 'No result' } }, operations: {}, relationships: [], limits: [],
    fields: {
      'Review.open': { label: 'record is open', values: { true: 'record is open', false: 'record is closed' } },
      'Review.shown': { label: 'shown' },
      'Review.params.enabled': { label: 'review setting', values: { true: 'review is enabled', false: 'review is disabled' } },
    } };
  const described = packet.readHostSemantics(semantics, [entry]);
  assert.deepEqual(described.entries, [entry]);
  const program = { model: entry.model.digest, entrypoint: 'Review', source: JSON.stringify({
    steps: [{ id: 'visible', let: { cel: 'input.open && params.enabled' } }], return: { record: { shown: { cel: 'visible' } } },
  }) };
  assert.equal(packet.reviewPrograms([program], described.entries, described.semantics).rules[0].returns[0].value,
    'yes when record is open and review is enabled, otherwise no');
  assert.ok(packet.alteredPrograms([program], described.entries, described.semantics).some(copy => copy.what === 'review is enabled'));
});
