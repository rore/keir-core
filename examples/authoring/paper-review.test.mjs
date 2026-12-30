import assert from 'node:assert/strict';
import test from 'node:test';
import { createCompiler } from '@keir/authoring/compiler';
import { digest, json } from '@keir/authoring/identity';
import { bindModel, invokeProgram, prepareProgram } from '@keir/runtime-node';
import { previewEffects } from '@keir/authoring/effect-preview';

const entrypoint = 'ReviewPaper';
const domain = { id: 'example.paperLibrary', version: '1' };
const model = Buffer.from(json({
  format: 'keir-dcm/6', domain, hostKey: { source: 'requestKey', type: 'example.PaperRead' },
  params: 'Criteria',
  types: {
    PaperId: { kind: 'nominal', base: 'String' },
    Terms: { kind: 'list', element: 'String', maxItems: 4 },
    MatchMode: { kind: 'enum', values: ['WHOLE_WORD', 'SUBSTRING'] },
    Criteria: { kind: 'record', fields: { terms: 'Terms', mode: 'MatchMode', foldCase: 'Boolean' } },
    PaperText: { kind: 'record', fields: { text: 'String' } },
    Result: { kind: 'record', fields: { match: 'Boolean' } },
  },
  capabilities: {},
  entrypoints: { [entrypoint]: {
    trigger: 'REQUEST', placement: 'ON_READ', input: 'PaperText', output: 'Result', effectGrant: 0,
    event: { idType: 'PaperId', sourceType: 'PaperId' },
    consumer: { id: 'example.paperText', version: '1', kind: 'EVALUATION' },
  } },
}));

test('installed packages match bounded private paper text using one unchanged artifact', async () => {
  const defaults = { terms: ['café', 'protocole'], mode: 'WHOLE_WORD', foldCase: true };
  const source = Buffer.from(json({
    language: 'keir/5', entrypoint, domain: { ...domain, fingerprint: digest(model) }, name: 'paper-text',
    params: { type: 'Criteria', defaults },
    steps: [{ id: 'matched', let: { cel: 'matchesAny(input.text, params.terms, params.mode, params.foldCase)' } }],
    return: { record: { match: { cel: 'matched' } } },
  }));
  const { artifact, diagnostics } = await createCompiler({ modelBytes: model }).compile(source);
  assert.deepEqual(diagnostics, []);
  assert.equal(JSON.parse(artifact).format, 'keir-artifact/6');
  const { boundModel, diagnostic } = bindModel(model, {});
  assert.equal(diagnostic, null);
  const whole = prepareProgram(artifact, boundModel, defaults);
  const substring = prepareProgram(artifact, boundModel, { ...defaults, mode: 'SUBSTRING' });
  assert.equal(whole.diagnostic, null);
  assert.equal(substring.diagnostic, null);

  const papers = new Map([
    ['both', { library: 'open', text: 'CAFE\u0301 — Protocole', tags: [] }],
    ['plural', { library: 'open', text: 'Cafés and protocols', tags: [] }],
    ['present', { library: 'open', text: 'Café genetics', tags: ['Evidence'] }],
    ['oversize', { library: 'open', text: 'Café ' + '測'.repeat(100), tags: [] }],
    ['denied', { library: 'restricted', text: 'Café conservation', tags: [] }],
  ]);
  const libraries = new Set(['open']);
  const snapshots = structuredClone(papers);
  let reads = 0, now = 0;
  const deadline = { clock: { nowMs: () => now }, expiresAtMs: 1000 };
  // Only the adapter sees the record's private text. The caller gets a checked
  // Boolean or an explicit unavailable result, never material for a prompt.
  async function read(id, program) {
    const paper = papers.get(id);
    if (!paper || !libraries.has(paper.library)) return { unavailable: 'DENIED' };
    if (now >= deadline.expiresAtMs) return { unavailable: 'EXPIRED' };
    reads++;
    if (Buffer.byteLength(paper.text) > 256) return { unavailable: 'TEXT_LIMIT' };
    const outcome = await invokeProgram(program, { text: paper.text }, {
      bindings: {}, event: { id, source: id }, requestKey: {}, deadline,
    });
    assert.equal(outcome.classification, 'COMPLETED');
    assert.deepEqual(outcome.effects, []);
    return { match: outcome.result.match, configDigest: outcome.configDigest };
  }
  const both = await read('both', whole.prepared);
  const plural = await read('plural', whole.prepared);
  const edited = await read('plural', substring.prepared);
  assert.equal(both.match, true);
  assert.equal(plural.match, false);
  assert.equal(edited.match, true);
  assert.equal(both.configDigest, plural.configDigest);
  assert.notEqual(edited.configDigest, both.configDigest);

  const changes = [];
  for (const id of ['both', 'plural', 'present']) {
    const { match } = await read(id, whole.prepared);
    if (match && !papers.get(id).tags.includes('Evidence')) changes.push({ id, add: 'Evidence' });
  }
  assert.deepEqual(changes, [{ id: 'both', add: 'Evidence' }]);
  assert.deepEqual(papers, snapshots);
  assert.deepEqual(await read('oversize', whole.prepared), { unavailable: 'TEXT_LIMIT' });
  const before = reads;
  assert.deepEqual(await read('denied', whole.prepared), { unavailable: 'DENIED' });
  now = deadline.expiresAtMs;
  assert.deepEqual(await read('both', whole.prepared), { unavailable: 'EXPIRED' });
  assert.equal(reads, before);
});

test('the installed SDK previews exact annotation tag changes with an isolated compiled effect', async t => {
  const outbound = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Preview cannot contact an external service'); });
  const hook = 'AnnotateSelection';
  const base = JSON.parse(model);
  base.params = 'TagSettings';
  base.types.TagSettings = { kind: 'record', fields: { tag: 'String' } };
  base.types.Annotation = { kind: 'record', fields: { yellow: 'Boolean' } };
  base.types.Added = { kind: 'record', fields: { changed: 'Boolean' } };
  base.capabilities = { 'annotations.addTag': {
    effect: 'WRITE', version: '1', parameters: { tag: { type: 'String', binding: 'agent' } }, result: 'Added', errors: ['TAG_LIMIT'],
  } };
  base.entrypoints = { [hook]: {
    trigger: 'EVENT', placement: 'AFTER_COMMIT', input: 'Annotation', output: 'Added', effectGrant: 1,
    event: { idType: 'PaperId', sourceType: 'PaperId' }, consumer: { id: 'example.annotationIntent', version: '1', kind: 'EVENT_REPORT' },
  } };
  const modelBytes = Buffer.from(json(base));
  const params = { tag: 'Evidence' };
  const source = Buffer.from(json({
    language: 'keir/5', entrypoint: hook, domain: { ...domain, fingerprint: digest(modelBytes) }, name: 'annotation-tag',
    params: { type: 'TagSettings', defaults: params },
    steps: [{ id: 'selected', let: { cel: 'input.yellow' } },
      { id: 'applied', call: 'annotations.addTag', args: { tag: { cel: 'params.tag' } }, when: 'selected' }],
    return: { record: { changed: { cel: 'selected ? applied.changed : false' } } },
  }));
  const { artifact, diagnostics } = await createCompiler({ modelBytes }).compile(source);
  assert.deepEqual(diagnostics, []);
  const annotations = Array.from({ length: 24 }, (_, index) => ({
    id: `annotation-${index + 1}`, paper: `paper-${index % 10 + 1}`, yellow: index < 8,
    tags: index < 2 ? ['evidence'] : [], version: 1,
  }));
  const original = structuredClone(annotations);
  const current = new Set(annotations.map(({ id }) => id));
  const deadline = { clock: { nowMs: () => 1 }, expiresAtMs: 1000 };
  const keys = new WeakMap();
  const libraryTag = value => value.trim().normalize('NFC').toLowerCase();
  const { boundModel, diagnostic } = bindModel(modelBytes, { 'annotations.addTag': {
    mode: 'simulation', version: '1', keyType: base.hostKey.type,
    async invoke({ tag }, _protected, _remaining, { requestKey, event }) {
      const target = keys.get(requestKey);
      assert.equal(event.source, target.id);
      if (target.tags.length === 8 && !target.tags.includes(libraryTag(tag)))
        return { kind: 'BUSINESS_REJECTION', code: 'TAG_LIMIT', effect: 'NONE' };
      const next = [...new Set([...target.tags, libraryTag(tag)])];
      const changed = next.length !== target.tags.length;
      target.tags = next;
      return { kind: 'SUCCESS', value: { changed }, effect: 'CONFIRMED' };
    },
  } });
  assert.equal(diagnostic, null);
  const { prepared } = prepareProgram(artifact, boundModel, params);
  const input = {
    kind: 'MANUAL', maxRecords: 100, snapshot: { records: annotations, total: annotations.length, complete: true, sampled: false }, deadline,
    authorize() { assert.equal(current.size, 24); },
    assertCurrent() { assert.deepEqual(annotations, original); },
    async simulate(target) {
      const requestKey = {}, before = [...target.tags];
      keys.set(requestKey, target);
      const result = await invokeProgram(prepared, { yellow: target.yellow }, {
        bindings: {}, event: { id: `simulate-${target.id}`, source: target.id }, requestKey, deadline,
      });
      keys.delete(requestKey);
      const facts = { before, after: target.tags, effects: result.effects, version: target.version, configDigest: result.configDigest };
      if (result.classification === 'BUSINESS_REJECTION') return { ...facts, state: 'INVALID' };
      if (result.classification !== 'COMPLETED') return { ...facts, state: 'FAILED' };
      if (!result.effects.length) return { ...facts, state: 'EXCLUDED' };
      if (before.length === target.tags.length) return { ...facts, state: 'UNCHANGED' };
      return { ...facts, state: 'CHANGE', operation: { capability: 'annotations.addTag', version: '1', tag: params.tag } };
    },
  };
  const report = await previewEffects(input);
  assert.deepEqual(report.counts, { CHANGE: 6, UNCHANGED: 2, EXCLUDED: 16, INVALID: 0, FAILED: 0, UNPROCESSED: 0 });
  assert.deepEqual(report.rows.filter(row => row.state === 'CHANGE').map(row => row.id),
    ['annotation-3', 'annotation-4', 'annotation-5', 'annotation-6', 'annotation-7', 'annotation-8']);
  assert.deepEqual(report.rows.slice(0, 8).map(({ before, after }) => [before, after]), [
    [['evidence'], ['evidence']], [['evidence'], ['evidence']],
    ...Array.from({ length: 6 }, () => [[], ['evidence']]),
  ]);
  assert.equal(report.confirmable, true);
  assert.ok(report.rows.every(row => row.configDigest === report.rows[0].configDigest));
  assert.deepEqual(annotations, original);
  assert.equal(outbound.mock.callCount(), 0);
  // This library adapter accepts selected saved annotations. Import behavior
  // is unsupported until the host declares a separate import simulation.
});
