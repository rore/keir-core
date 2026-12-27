// Run from a consumer with the candidate SDK and runtime installed.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { createCompiler } from '@keir/authoring/compiler';
import { digest, json } from '@keir/authoring/identity';
import { PreparationError, preparePublishedMiniApp } from '@keir/authoring/mini-app-preparation';
import { EVALUATION_PACKET_PIN, loadPreparationPacket, readPackagedPreparationPacket } from '@keir/authoring/preparation-packet';
import { bindModel, invokeProgram } from '@keir/runtime-node';
import { prepareMiniApp } from '@keir/runtime-node/mini-app';

const entrypoint = 'Review', domain = { id: 'example.read-review', version: '1' };
const input = { available: 'Boolean', excluded: 'Boolean', first: 'Boolean', second: 'Boolean', third: 'Boolean' };
const output = { visible: 'Boolean', section: 'String' };
const dcm = {
  format: 'keir-dcm/4', domain, hostKey: { source: 'requestKey', type: 'example.ReviewKey' }, capabilities: {},
  types: { Id: { kind: 'nominal', base: 'String' }, Input: { kind: 'record', fields: input },
    Output: { kind: 'record', fields: output } },
  entrypoints: { [entrypoint]: { trigger: 'REQUEST', placement: 'ON_READ', input: 'Input', output: 'Output', effectGrant: 0,
    event: { idType: 'Id', sourceType: 'Id' }, consumer: { id: 'example.review', kind: 'EVALUATION', version: '1' } } },
};
const dcmBytes = Buffer.from(json(dcm)), model = { digest: digest(dcmBytes), domainId: domain.id, domainVersion: domain.version };
const definition = { dcmBytes, definitionId: 'review', pins: { hook: entrypoint, modelRef: model, compiler: 'keir-compiler-java/0.6.0' } };
const { boundModel, diagnostic } = bindModel(dcmBytes, {});
assert.equal(diagnostic, null);
// Use intentionally swapped labels to verify that the review exposes the exact mapping.
const sections = [{ id: 'first', label: 'Second section' }, { id: 'second', label: 'First section' }, { id: 'other', label: 'Other' }];
const view = { entrypoint, sectionField: 'section', sections };
const schema = fields => ({ type: 'object', additionalProperties: false, required: Object.keys(fields),
  properties: Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, { type: value.toLowerCase() }])) });
const isolation = { initial: schema({}), operations: [{ id: 'review.item', entrypoints: [entrypoint],
  input: schema(input), observation: schema(output) }] };
const doc = {
  format: 'keir-host-semantics/1', version: 1, compatibleWith: [], incompatibleWith: [], domains: [domain],
  events: { Review: { label: 'Review an item', when: 'On read.', startedBy: 'Reading.', input: 'Item facts.',
    result: 'The section for an included item.', failure: 'No result is available.' } },
  operations: {}, relationships: [], limits: [],
  fields: Object.fromEntries(Object.keys({ ...input, ...output }).map(name => [`Review.${name}`,
    { label: name, values: { true: name, false: `not ${name}` } }])),
};
let missingInvocation = false, providerCalls = 0;
const host = {
  id: domain.id,
  discover: () => ({ status: 'COMPLETE', snapshot: 'fixture', entries: [{
    model, format: dcm.format, domain, entrypoints: dcm.entrypoints, capabilities: dcm.capabilities, types: dcm.types,
  }] }),
  semantics: () => doc,
  isolation: () => isolation,
  resolveDefinition: () => definition,
  async observeCase({ actions, caseDigest, manifestBytes, artifacts }) {
    const bundle = prepareMiniApp(manifestBytes, artifacts, { [entrypoint]: boundModel });
    const rows = [], invocations = [];
    for (const { id, args } of actions) {
      const out = await invokeProgram(bundle.hooks[entrypoint], args, { event: { id, source: 'sample' }, requestKey: {},
        bindings: {}, deadline: { clock: { nowMs: () => 0 }, expiresAtMs: 1000 } });
      assert.equal(out.classification, 'COMPLETED');
      assert.deepEqual(out.effects, []);
      rows.push({ step: id, state: 'KNOWN', facts: out.result });
      if (!missingInvocation) invocations.push({ step: id, entrypoint });
    }
    return { bundleDigest: bundle.bundleDigest, caseDigest, rows, invocations };
  },
};
const steps = [
  { id: 'show', let: { cel: 'input.available && !input.excluded' } },
  { id: 'first', let: { cel: 'input.first' } },
  { id: 'second', let: { cel: 'input.second' } },
  { id: 'third', let: { cel: 'input.third' } },
];
const suite = [
  ['First', true, false, true, false, 'first'],
  ['Second', true, false, false, true, 'second'],
  ['Other', true, false, false, false, 'other'],
  ['Both', true, false, true, true, 'first'],
  ['Excluded', true, true, true, false, ''],
  ['Unavailable', false, false, true, false, ''],
];
const provider = {
  async complete(request) {
    providerCalls++;
    const text = message => ({ text: message, calls: [], usage: { inputTokens: 1, outputTokens: 1 } });
    if (request.toolResult) return text('The checks finished.');
    const { currentContext: { base, snapshot }, currentUserMessage } = JSON.parse(request.input);
    const inline = currentUserMessage.startsWith('inline');
    const four = currentUserMessage.startsWith('four');
    const selections = {
      reverse: 'second ? "second" : first ? "first" : "other"',
      negated: 'first ? "first" : !second ? "other" : "second"',
      'nested-first': '!input.first ? (input.second ? "second" : "other") : "first"',
      'nested-branch': 'first ? (third ? "third" : "first") : second ? "second" : "other"',
      'split-yes': '!first ? inner : "first"',
      'split-no': 'first ? "first" : inner',
      'named-chain': 'inner',
    };
    const selection = selections[currentUserMessage.replace(/-no-overlap$/, '')]
      ?? (inline ? 'input.first == true ? ("first") : (!(!input.second) ? "second" : "other")'
        : 'first ? "first" : second ? "second" : ' + (four ? 'third ? "third" : "other"' : '"other"'));
    const inner = currentUserMessage.startsWith('split-') ? 'second ? "second" : "other"'
      : currentUserMessage.startsWith('named-chain') ? 'first ? "first" : second ? "second" : "other"' : null;
    // The four-section case covers the last pair. Omitting "Both" leaves
    // only the first pair untested, which the old check silently accepted.
    const examples = four ? [...suite,
      ['Third', true, false, false, false, 'third', true],
      ['LastPair', true, false, false, true, 'second', true],
    ] : suite;
    const actions = examples.filter(([id]) => !currentUserMessage.endsWith('no-overlap') || id !== 'Both')
      .map(([id, available, excluded, first, second, section, third = false]) => ({
      id, operation: 'review.item', args: { available, excluded, first, second, third },
      facts: currentUserMessage === 'incomplete' ? { visible: section !== '' } : { visible: section !== '', section },
    }));
    return { ...text(''), calls: [{ id: 'prepare', name: 'prepare_candidate', arguments: { candidate: {
      base, snapshot, view: four ? { ...view, sections: [...sections.slice(0, 2), { id: 'third', label: 'Third' }, sections[2]] } : view,
      agreement: { outcomes: ['Show each matching item once.'], exclusions: [] },
      programs: [{ model: model.digest, entrypoint, domain, name: 'classify',
        steps: inner ? [...steps, { id: 'inner', let: { cel: inner } }] : steps,
        return: [{ name: 'visible', value: { cel: 'show' } }, { name: 'section', value: { cel: `show ? (${selection}) : ""` } }] }],
      cases: [{ id: 'Classification', initial: {}, actions }],
    } } }] };
  },
};
const session = { actor: 'example', sessionId: 'fixture', authorize() {} };
const oldGuide = await loadPreparationPacket(await readPackagedPreparationPacket());
const old = createAuthoring({ host, provider, store: sqliteStore(new DatabaseSync(':memory:')), packet: oldGuide });
await assert.rejects(old.command(session, { action: 'send', version: 0, operationId: 'old', text: 'classify' }), /AUTHORING_GUIDE_UNAVAILABLE/);
await assert.rejects(preparePublishedMiniApp({ programs: [{ model: model.digest, entrypoint }], cases: [] }, {
  packet: oldGuide, resolveDefinition: () => definition, check() {}, validatePlan() {},
  compiler: { compile: () => assert.fail('Old packet reached compilation') },
}), { code: 'EVALUATION_PACKET_REQUIRED' });
await assert.rejects(preparePublishedMiniApp({ programs: [{ model: model.digest, entrypoint }], cases: [] }, {
  packet: oldGuide, check() {},
  resolveDefinition: () => assert.fail('An invalid host plan reached definition resolution'),
  validatePlan() { throw new PreparationError('SELECTION_OCCUPIED', '/selection'); },
}), { code: 'SELECTION_OCCUPIED', path: '/selection' });
assert.equal(providerCalls, 0);
const pkg = await readPackagedPreparationPacket({ evaluation: true });
assert.ok(await loadPreparationPacket(pkg));
assert.equal(await loadPreparationPacket({ ...pkg, evaluationReview: Buffer.from('changed') }), null);

const db = new DatabaseSync(':memory:');
const storage = sqliteStore(db);
let tamper = false;
const authoring = createAuthoring({ host, provider, compiler: createCompiler(), store: {
  ...storage,
  async read() {
    const state = await storage.read();
    if (tamper) state.active.source.view.sections.reverse();
    return state;
  },
} });
let state = await authoring.read(session), count = 0;
async function command(action, text) {
  const request = { action, version: state.version, operationId: `cmd-${++count}`, text };
  try { state = await authoring.command(session, request); }
  catch (error) { state = await authoring.read(session); throw error; }
}
for (const text of ['incomplete', 'reverse', 'no-overlap', 'inline-no-overlap', 'four-no-overlap',
  'negated-no-overlap', 'nested-first-no-overlap', 'nested-branch-no-overlap', 'split-yes-no-overlap', 'split-no-no-overlap',
  'named-chain-no-overlap']) {
  await command('send', text).catch(error => { assert.ok(error.code); });
  assert.equal(state.proposal, undefined);
}
missingInvocation = true;
await command('send', 'classify').catch(error => { assert.ok(error.code); });
assert.equal(state.proposal, undefined);
missingInvocation = false;
await command('send', 'named-chain');
assert.equal(state.proposal.source.view.sections.length, 3);
await command('send', 'negated');
assert.equal(state.proposal.source.view.sections.length, 3);
await command('send', 'four');
assert.equal(state.proposal.source.view.sections.length, 4);
await command('send', 'inline');
assert.deepEqual(state.proposal.source.view, view);
assert.equal(state.proposal.source.preparation, EVALUATION_PACKET_PIN);
assert.deepEqual(state.proposal.source.review.rules[0].returns.map(({ label }) => label), ['section', 'visible']);
assert.match(state.proposal.source.review.rules[0].returns[0].value, /Second section \(“first”\).*First section \(“second”\)/);
await command('confirm');
assert.ok(state.draft.evidence.passed && state.draft.evidence.eligible);
await command('approve');
assert.equal(state.active, null);
await command('activate');
assert.deepEqual((await authoring.selected()).view, view);
assert.equal(state.selection.status, 'LIVE');
tamper = true;
assert.equal((await authoring.read(session)).selection.status, 'BLOCKED');
console.log('Evaluation SDK passes exact case checks, rejects incomplete results and missing invocations, and activates the approved ordered view.');
