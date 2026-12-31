import assert from 'node:assert/strict';
import test from 'node:test';
import { createCompiler } from '@keir/authoring/compiler';
import { digest, json } from '@keir/authoring/identity';
import { bindModel, invokeProgram, prepareProgram } from '@keir/runtime-node';
import { previewEffects } from '@keir/authoring/effect-preview';
import { runReviewedEffects } from '@keir/authoring/reviewed-effects';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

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

test('the installed SDK previews exact annotation tags and recovers an interrupted approved run', async t => {
  const outbound = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Unexpected outbound request'); });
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
  // This library adapter only supports selected saved annotations.

  const dir = mkdtempSync(join(tmpdir(), 'paper-reviewed-effects-'));
  const path = join(dir, 'library.sqlite');
  let db;
  const reviewed = report.rows.filter(({ state }) => state === 'CHANGE');
  const initializeLibrary = file => {
    const library = new DatabaseSync(file);
    library.exec(`CREATE TABLE annotations(id TEXT PRIMARY KEY, tags TEXT, version INTEGER, yellow INTEGER NOT NULL);
      CREATE TABLE plan(position INTEGER PRIMARY KEY, target TEXT NOT NULL);
      CREATE TABLE claims(key TEXT PRIMARY KEY, id TEXT UNIQUE, state TEXT);
      CREATE TABLE receipts(key TEXT PRIMARY KEY, id TEXT, tags TEXT);`);
    const store = library.prepare('INSERT INTO plan VALUES (?,?)');
    const insert = library.prepare('INSERT INTO annotations VALUES (?,?,?,?)');
    library.exec('BEGIN IMMEDIATE');
    for (const { id, tags, version, yellow } of original) insert.run(id, json(tags), version, +yellow);
    reviewed.forEach((target, position) => store.run(position, json(target)));
    library.exec('COMMIT');
    return library;
  };
  try {
    db = initializeLibrary(path);
    const interrupted = new AbortController();
    let loseSecond = true;
    const native = bindModel(modelBytes, { 'annotations.addTag': {
      mode: 'real', version: '1', keyType: base.hostKey.type,
      async invoke({ tag }, _protected, _remaining, { requestKey, event }) {
        const target = keys.get(requestKey);
        const id = event.source, key = event.id;
        db.exec('BEGIN IMMEDIATE');
        let committed = false;
        try {
          const claim = db.prepare('SELECT * FROM claims WHERE key=? AND id=?').get(key, id);
          const record = db.prepare('SELECT * FROM annotations WHERE id=?').get(id);
          assert.equal(claim.state, 'OPEN');
          assert.equal(record.version, target.version);
          assert.equal(record.yellow, 1);
          assert.equal(record.tags, json(target.before));
          assert.equal(tag, target.operation.tag);
          const after = json([...JSON.parse(record.tags), libraryTag(tag)]);
          assert.equal(after, json(target.after));
          db.prepare('UPDATE annotations SET tags=?,version=version+1 WHERE id=? AND version=?').run(after, id, target.version);
          db.prepare('INSERT INTO receipts VALUES (?,?,?)').run(key, id, after);
          db.exec('COMMIT');
          committed = true;
        } finally {
          if (!committed) db.exec('ROLLBACK');
        }
        if (loseSecond && id === 'annotation-4') {
          interrupted.abort();
          return { kind: 'UNKNOWN_COMMIT', effect: 'UNKNOWN' };
        }
        return { kind: 'SUCCESS', value: { changed: true }, effect: 'CONFIRMED' };
      },
    } });
    assert.equal(native.diagnostic, null);
    const real = prepareProgram(artifact, native.boundModel, params);
    const run = async signal => {
      const plan = db.prepare('SELECT target FROM plan ORDER BY position').all().map(({ target }) => JSON.parse(target));
      return runReviewedEffects({ deadline, maxTargets: plan.length, signal,
      authorize() { assert.equal(current.size, 24); },
      claim() {
        assert.equal(db.prepare("SELECT count(*) n FROM claims WHERE state='OPEN'").get().n, 0);
        const target = plan.find(({ id }) => !db.prepare('SELECT key FROM claims WHERE id=?').get(id));
        if (!target) return null;
        const key = `reviewed-${target.id}`;
        db.prepare("INSERT INTO claims VALUES (?,?,'OPEN')").run(key, target.id);
        return { key, target };
      },
      async dispatch({ key, target }) {
        const record = db.prepare('SELECT tags,version,yellow FROM annotations WHERE id=?').get(target.id);
        if (!record || record.version !== target.version || record.tags !== json(target.before))
          return { classification: 'STALE', effects: [] };
        const requestKey = {};
        keys.set(requestKey, target);
        try {
          const outcome = await invokeProgram(real.prepared, { yellow: record.yellow === 1 }, {
            bindings: {}, event: { id: key, source: target.id }, requestKey, deadline,
          });
          assert.equal(outcome.configDigest, target.configDigest);
          return outcome;
        } finally { keys.delete(requestKey); }
      },
      settle({ key }, outcome) {
        if (outcome.effects.some(({ state }) => state === 'UNKNOWN')) return 'UNRESOLVED';
        assert.ok(['COMPLETED', 'STALE'].includes(outcome.classification));
        assert.equal(!!db.prepare('SELECT key FROM receipts WHERE key=?').get(key), outcome.classification === 'COMPLETED');
        assert.equal(db.prepare("UPDATE claims SET state='DONE' WHERE key=? AND state='OPEN'").run(key).changes, 1);
        return 'SETTLED';
      },
      });
    };
    assert.equal((await run(interrupted.signal)).status, 'UNRESOLVED');
    assert.equal(db.prepare('SELECT count(*) n FROM receipts').get().n, 2);
    db.close();
    db = new DatabaseSync(path);
    const originalKey = 'reviewed-annotation-4';
    db.exec('BEGIN IMMEDIATE');
    assert.deepEqual({ ...db.prepare('SELECT id,tags FROM receipts WHERE key=?').get(originalKey) },
      { id: 'annotation-4', tags: '["evidence"]' });
    assert.equal(db.prepare("UPDATE claims SET state='DONE' WHERE key=? AND state='OPEN'").run(originalKey).changes, 1);
    db.exec('COMMIT');
    loseSecond = false;
    assert.equal((await run()).processed, 4);
    assert.deepEqual(db.prepare('SELECT id FROM receipts ORDER BY rowid').all().map(({ id }) => id), reviewed.map(({ id }) => id));
    assert.equal(db.prepare("SELECT count(*) n FROM annotations WHERE tags='[\"evidence\"]'").get().n, 8);
    assert.equal(db.prepare('SELECT count(*) n FROM annotations WHERE version=2').get().n, 6);

    // A second independent library uses the original preview, then changes
    // one target and adds a matching annotation before confirming.
    db.close();
    db = initializeLibrary(join(dir, 'changed-library.sqlite'));
    db.prepare('UPDATE annotations SET tags=?,yellow=0,version=version+1 WHERE id=?').run('["edited"]', 'annotation-6');
    db.prepare('INSERT INTO annotations VALUES (?,?,?,?)').run('annotation-25', '[]', 1, 1);
    assert.equal((await run()).processed, 6);
    assert.deepEqual(db.prepare('SELECT id FROM receipts ORDER BY rowid').all().map(({ id }) => id),
      ['annotation-3', 'annotation-4', 'annotation-5', 'annotation-7', 'annotation-8']);
    assert.equal(db.prepare('SELECT tags FROM annotations WHERE id=?').get('annotation-6').tags, '["edited"]');
    assert.equal(db.prepare('SELECT tags FROM annotations WHERE id=?').get('annotation-25').tags, '[]');
  } finally {
    db?.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
