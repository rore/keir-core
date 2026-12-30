import assert from 'node:assert/strict';
import test from 'node:test';
import { createCompiler } from '@keir/authoring/compiler';
import { digest, json } from '@keir/authoring/identity';
import { bindModel, invokeProgram, prepareProgram } from '@keir/runtime-node';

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
