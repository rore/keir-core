import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { configuredCandidate, configuredTool } from './configured-packet.mjs';
import { evaluationCandidate, evaluationTool } from './evaluation-packet.mjs';
import { prepareCandidateTool, readCandidate } from './prepare-candidate-v3.mjs';
import { digest } from '../authoring-sdk/identity-bytes.mjs';
import { isSettingsPreparationPin, loadPreparationPacket, readPreparationPacket, SETTINGS_PACKET_PIN, supportsSettings } from '../authoring-sdk/preparation-packet.mjs';

test('configured authoring wire adds settings only for a published configured model', () => {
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
  wire.programs[0].params.type = 'Forged';
  assert.equal(parse({ candidate: wire }, isolation, [model]).problem.path, '/candidate/programs/0/params');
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
