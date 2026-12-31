import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { backup, DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { previewEffects } from '@keir/authoring/effect-preview';
import { compareSemantics, digest, json, semanticsIdentity } from '@keir/authoring/identity';
import { runReviewedEffects } from '@keir/authoring/reviewed-effects';
import { bindModel, invokeProgram } from '@keir/runtime-node';
import { prepareMiniApp } from '@keir/runtime-node/mini-app';

const domain = { id: 'example.paperLibrary', version: '1' };
const hook = 'AnnotateSelection';
const capability = 'annotations.addTag';
const keyType = 'example.PaperRead';
let now = 0;
const deadline = { clock: { nowMs: () => now }, expiresAtMs: 1000 };
const consumer = { id: 'example.annotationIntent', version: '1', kind: 'EVENT_REPORT' };
const model = Buffer.from(json({
  format: 'keir-dcm/6', domain, params: 'TagSettings', hostKey: { source: 'requestKey', type: keyType },
  types: {
    PaperId: { kind: 'nominal', base: 'String' },
    Annotation: { kind: 'record', fields: { yellow: 'Boolean' } },
    Added: { kind: 'record', fields: { changed: 'Boolean' } },
    TagSettings: { kind: 'record', fields: { tag: 'String' } },
  },
  capabilities: { [capability]: {
    effect: 'WRITE', version: '1', parameters: { tag: { type: 'String', binding: 'agent' } },
    result: 'Added', errors: ['TAG_LIMIT'],
  } },
  entrypoints: { [hook]: {
    trigger: 'EVENT', placement: 'AFTER_COMMIT', input: 'Annotation', output: 'Added', effectGrant: 1,
    event: { idType: 'PaperId', sourceType: 'PaperId' },
    consumer,
  } },
}));
const shape = properties => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const boolean = { type: 'boolean' };
const operation = 'paper.simulateAnnotation';
const { boundModel, diagnostic } = bindModel(model, { [capability]: {
  mode: 'simulation', version: '1', keyType,
  async invoke(args, _protected, _remaining, { requestKey, event }) {
    assert.equal(event.source, requestKey.id);
    assert.equal(requestKey.operation, undefined);
    requestKey.operation = { capability, version: '1', args: structuredClone(args) };
    const tag = args.tag.trim().normalize('NFC').toLowerCase();
    const changed = !requestKey.tags.includes(tag);
    if (changed && requestKey.tags.length >= 8)
      return { kind: 'BUSINESS_REJECTION', code: 'TAG_LIMIT', effect: 'NONE' };
    if (changed) requestKey.tags.push(tag);
    return { kind: 'SUCCESS', value: { changed }, effect: 'CONFIRMED' };
  },
} });
assert.equal(diagnostic, null);

async function simulate(bundle, record) {
  const requestKey = structuredClone(record);
  const outcome = await invokeProgram(bundle.hooks[hook], { yellow: record.yellow }, {
    event: { id: record.id, source: record.id }, requestKey, bindings: {}, deadline,
  });
  assert.equal(outcome.configDigest, bundle.configDigest);
  return { outcome, after: requestKey.tags, operation: requestKey.operation };
}

const host = {
  id: domain.id, models: [model],
  semantics: {
    format: 'keir-host-semantics/1', version: 1, domains: [domain], compatibleWith: [], incompatibleWith: [],
    events: { [hook]: { label: 'Apply to an annotation', when: 'After a reader confirms a manual plan.',
      startedBy: 'The reader.', input: 'The selected annotation color.',
      result: 'Whether the tag changed.', failure: 'The host reports what it can verify.' } },
    operations: { [capability]: { label: 'Add a tag', does: 'Add a normalized tag to this annotation.',
      appliesTo: 'Only the selected annotation.', outcomes: { CONFIRMED: 'The operation completed.',
        NONE: 'No tag was added.', UNKNOWN: 'A native effect is uncertain.' } } },
    fields: {
      [`${hook}.yellow`]: { label: 'highlight color', values: { true: 'yellow', false: 'not yellow' } },
      [`${hook}.params.tag`]: { label: 'requested tag' },
      [`${capability}.tag`]: { label: 'tag text' },
      [`${capability}.changed`]: { label: 'tag changed' },
    },
    relationships: [], limits: ['A tag is stored only once per annotation.'],
  },
  isolation: { initial: shape({}), operations: [{ id: operation, entrypoints: [hook],
    input: shape({ yellow: boolean, alreadyTagged: boolean }), observation: shape({ changed: boolean, called: boolean }) }] },
  async observeCase({ actions, caseDigest, manifestBytes, artifacts, params }) {
    const bundle = prepareMiniApp(manifestBytes, artifacts, { [hook]: boundModel }, params);
    const rows = [], invocations = [];
    for (const { id, args } of actions) {
      const { outcome, operation } = await simulate(bundle, { id, yellow: args.yellow, tags: args.alreadyTagged ? ['evidence'] : [] });
      const called = operation !== undefined;
      assert.equal(outcome.classification, 'COMPLETED');
      assert.equal(outcome.effects.length, Number(called));
      rows.push({ step: id, state: 'KNOWN', facts: { changed: outcome.result.changed, called } });
      invocations.push({ step: id, entrypoint: hook, configDigest: outcome.configDigest });
    }
    return { caseDigest, bundleDigest: bundle.bundleDigest, rows, invocations };
  },
};
const yellowExamples = [
  { id: 'Positive', operation, args: { yellow: true, alreadyTagged: false }, facts: { changed: true, called: true } },
  { id: 'Negative', operation, args: { yellow: false, alreadyTagged: false }, facts: { changed: false, called: false } },
  { id: 'Present', operation, args: { yellow: true, alreadyTagged: true }, facts: { changed: false, called: true } },
];
const nonYellowExamples = [
  { id: 'Positive', operation, args: { yellow: false, alreadyTagged: false }, facts: { changed: true, called: true } },
  { id: 'Negative', operation, args: { yellow: true, alreadyTagged: false }, facts: { changed: false, called: false } },
  { id: 'Present', operation, args: { yellow: false, alreadyTagged: true }, facts: { changed: false, called: true } },
];
const requestText = nonYellow => nonYellow ? 'Add Evidence to non-yellow annotations.' : 'Add Evidence to yellow annotations.';
const providerFor = nonYellow => ({ async complete({ input, toolResult }) {
  assert.equal(toolResult, undefined, toolResult?.output);
  const { currentContext: { base, snapshot, entries } } = JSON.parse(input);
  const candidate = { base, snapshot, agreement: { outcomes: [requestText(nonYellow)], exclusions: [] },
    programs: [{ model: entries[0].model.digest, entrypoint: hook, domain, name: 'annotation-tag',
      params: { type: 'TagSettings', defaults: json({ tag: 'Evidence' }) },
      steps: [{ id: 'selected', let: { cel: nonYellow ? '!input.yellow' : 'input.yellow' } },
        { id: 'applied', call: capability, args: [{ name: 'tag', value: { cel: 'params.tag' } }], when: 'selected', onError: [] }],
      return: [{ name: 'changed', value: { cel: 'selected ? applied.changed : false' } }] }],
    cases: [{ id: 'Colors', initial: {}, actions: nonYellow ? nonYellowExamples : yellowExamples }],
  };
  return { text: '', usage: { inputTokens: 1, outputTokens: 1 },
    calls: [{ id: 'annotation', name: 'prepare_candidate', arguments: { candidate } }] };
} });

const nonYellow = process.argv.includes('--non-yellow');
const text = requestText(nonYellow);
const session = { actor: 'reader', sessionId: 'paper', authorize() { return canRead; } };
let canRead = true;
const openStudio = (db, provider, semantics = host.semantics) =>
  createAuthoring({ host: { ...host, semantics }, provider, store: sqliteStore(db) });
const offlineProvider = { complete() { throw new Error('Recovery cannot author.'); } };

async function author(studio, request) {
  let state = await studio.read(session);
  for (const action of ['send', 'confirm', 'approve', 'activate']) {
    state = await studio.command(session, { action, operationId: action, version: state.version,
      ...(action === 'send' && { text: request }) });
    if (action === 'send') assert.ok(state.proposal, JSON.stringify(state));
    if (action === 'confirm') assert.ok(state.draft.evidence.eligible, JSON.stringify(state.draft.evidence));
  }
  const selected = await studio.selected();
  assert.equal(selected.evidenceId, state.active.evidence.id);
  assert.deepEqual(selected.params, { tag: 'Evidence' });
  return selected;
}

const records = [
  { id: 'yellow', yellow: true, tags: ['reading'], version: 1 },
  { id: 'other', yellow: false, tags: ['reading'], version: 2 },
  { id: 'yellow-tagged', yellow: true, tags: ['evidence'], version: 1 },
  { id: 'other-tagged', yellow: false, tags: ['evidence'], version: 2 },
  { id: 'yellow-next', yellow: true, tags: [], version: 1 },
  { id: 'other-next', yellow: false, tags: [], version: 1 },
  { id: 'yellow-stale', yellow: true, tags: [], version: 1 },
  { id: 'other-stale', yellow: false, tags: [], version: 1 },
];
const scope = records.map(({ id }) => id);
const encode = value => digest(json(value));
function pin(selection, semantics = host.semantics) {
  const { revisionId, evidenceId, bundleDigest, configDigest, params, manifestBytes, artifacts } = selection;
  return encode({ revisionId, evidenceId, model: digest(model), consumer, semantics: semanticsIdentity(semantics),
    bundleDigest, configDigest, params, manifest: digest(manifestBytes), artifact: digest(artifacts[hook]),
    actor: session.actor, scope });
}
async function preparePlan(db) {
const studio = openStudio(db, providerFor(nonYellow));
const selected = await author(studio, text);
const bundle = prepareMiniApp(selected.manifestBytes, selected.artifacts, { [hook]: boundModel }, selected.params);
assert.equal(bundle.bundleDigest, selected.bundleDigest);
assert.equal(bundle.configDigest, selected.configDigest);
const saved = structuredClone(records);
const snapshot = { records, total: records.length, complete: true, sampled: false };
const preview = {
  snapshot, kind: 'MANUAL', maxRecords: 8, deadline, authorize: session.authorize,
  async assertCurrent() {
    assert.deepEqual(records, saved);
    assert.deepEqual(await studio.selected(), selected);
  },
  async simulate(record) {
    const { outcome, after, operation } = await simulate(bundle, record);
    assert.equal(outcome.classification, 'COMPLETED');
    assert.equal(outcome.effects.length, Number(operation !== undefined));
    return { state: !operation ? 'EXCLUDED' : outcome.result.changed ? 'CHANGE' : 'UNCHANGED',
      before: record.tags, after, operation, yellow: record.yellow, version: record.version, configDigest: outcome.configDigest };
  },
};
const report = await previewEffects(preview);
assert.equal(report.confirmable, true);
assert.deepEqual(report.counts, { CHANGE: 3, UNCHANGED: 1, EXCLUDED: 4, INVALID: 0, FAILED: 0, UNPROCESSED: 0 });
const changes = report.rows.filter(({ state }) => state === 'CHANGE');
const targetId = nonYellow ? 'other' : 'yellow';
assert.deepEqual(changes.map(row => row.id), [targetId, `${targetId}-next`, `${targetId}-stale`]);
assert.deepEqual(changes[0], { id: targetId, state: 'CHANGE', before: ['reading'], after: ['reading', 'evidence'],
  operation: { capability, version: '1', args: { tag: 'Evidence' } },
  yellow: !nonYellow, version: nonYellow ? 2 : 1, configDigest: selected.configDigest });
const incomplete = await previewEffects({ ...preview, snapshot: { ...snapshot, complete: false, records: records.slice(0, 2) } });
assert.equal(incomplete.confirmable, false);
assert.equal(incomplete.counts.UNPROCESSED, 6);
assert.deepEqual(records, saved);

using alternateDb = new DatabaseSync(':memory:');
const alternate = await author(openStudio(alternateDb, providerFor(!nonYellow)), requestText(!nonYellow));
const substitute = { ...alternate, revisionId: selected.revisionId, evidenceId: selected.evidenceId };
const substitutedBundle = prepareMiniApp(substitute.manifestBytes, substitute.artifacts, { [hook]: boundModel }, substitute.params);
assert.equal(substitutedBundle.bundleDigest, substitute.bundleDigest);
assert.notEqual(substitute.bundleDigest, selected.bundleDigest);
assert.equal(substitute.configDigest, selected.configDigest);
const alternateSettings = { tag: 'Different' };
const reconfiguredBundle = prepareMiniApp(selected.manifestBytes, selected.artifacts, { [hook]: boundModel }, alternateSettings);
assert.equal(reconfiguredBundle.bundleDigest, selected.bundleDigest);
assert.notEqual(reconfiguredBundle.configDigest, selected.configDigest);
const reconfigured = { ...selected, params: alternateSettings, configDigest: reconfiguredBundle.configDigest };
const compatibleSemantics = { ...host.semantics, version: 2, compatibleWith: [1] };
const compatibleSdk = openStudio(db, offlineProvider, compatibleSemantics);
assert.equal(compareSemantics(host.semantics.version, compatibleSemantics), 'COMPATIBLE');
assert.deepEqual(await compatibleSdk.selected(), selected);

// This disposable library supports one confirmed run per database.
db.exec(`CREATE TABLE annotations(id TEXT PRIMARY KEY, yellow INTEGER, tags TEXT, version INTEGER);
  CREATE TABLE plan(id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL, digest TEXT NOT NULL, actor TEXT);
  CREATE TABLE claims(key TEXT PRIMARY KEY, id TEXT UNIQUE, state TEXT NOT NULL);
  CREATE TABLE receipts(key TEXT PRIMARY KEY, id TEXT NOT NULL, tags TEXT NOT NULL);`);
for (const { id, yellow, tags, version } of saved)
  db.prepare('INSERT INTO annotations VALUES (?,?,?,?)').run(id, Number(yellow), json(tags), version);
const reviewed = { selection: pin(selected), expiresAtMs: deadline.expiresAtMs, changes };
const reviewedDigest = encode(reviewed);
db.prepare('INSERT INTO plan(id,body,digest) VALUES (1,?,?)').run(json(reviewed), reviewedDigest);
return { studio, selected, reviewedDigest, changes, targetId, incomplete, substitute, reconfigured, compatibleSdk, compatibleSemantics };
}

const receiptCount = db => db.prepare('SELECT count(*) AS count FROM receipts').get().count;
const claimCount = db => db.prepare('SELECT count(*) AS count FROM claims').get().count;
const annotation = (db, id) => db.prepare('SELECT yellow,tags,version FROM annotations WHERE id=?').get(id);
const authorized = actor => actor === session.actor && session.authorize() && now < deadline.expiresAtMs;
const hasReceipt = (db, key, target) => {
  const row = db.prepare('SELECT id,tags FROM receipts WHERE key=?').get(key);
  return row?.id === target.id && row.tags === json(target.after);
};
function loadPlan(db) {
  const row = db.prepare('SELECT body,digest,actor FROM plan WHERE id=1').get();
  const plan = JSON.parse(row.body);
  assert.equal(encode(plan), row.digest);
  assert.equal(plan.expiresAtMs, deadline.expiresAtMs);
  return { plan, digest: row.digest, actor: row.actor };
}
let dispatches = 0;
let nativeError;
function runner(db, { dispatchEnabled, loseReply = false, cancel, semantics = host.semantics, selection } = {}) {
  const journal = sqliteStore(db);
  const sdk = openStudio(db, offlineProvider, semantics);
  const freshSelection = selection ?? (() => sdk.selected());
  const claims = db.prepare('SELECT key,id,state FROM claims');
  const closeClaim = db.prepare("UPDATE claims SET state='DONE' WHERE key=? AND state='OPEN'");
  const openClaim = () => claims.all().find(row => row.state === 'OPEN');
  const { plan } = loadPlan(db);
  const native = dispatchEnabled && bindModel(model, { [capability]: {
    mode: 'real', version: '1', keyType,
    async invoke(args, _protected, _remaining, { requestKey: target, event }) {
      const version = journal.read()?.version;
      const current = await freshSelection();
      db.exec('BEGIN IMMEDIATE');
      try {
        assert.ok(authorized(loadPlan(db).actor) && scope.includes(target.id));
        // The checked selection and the native write share this journal's SQLite database.
        assert.equal(journal.read()?.version, version, 'The approval snapshot changed before apply.');
        assert.equal(pin(current, semantics), plan.selection);
        assert.deepEqual({ ...openClaim() }, { key: event.id, id: event.source, state: 'OPEN' });
        assert.equal(event.source, target.id);
        assert.deepEqual(plan.changes.find(({ id }) => id === target.id), target);
        assert.deepEqual({ capability, version: '1', args: { ...args } }, target.operation);
        assert.deepEqual({ ...annotation(db, target.id) }, { yellow: Number(target.yellow), version: target.version, tags: json(target.before) });
        const tag = args.tag.trim().normalize('NFC').toLowerCase();
        assert.ok(target.before.length < 8 && !target.before.includes(tag));
        const tags = json([...target.before, tag]);
        assert.equal(tags, json(target.after));
        assert.equal(db.prepare('UPDATE annotations SET tags=?,version=version+1 WHERE id=? AND version=?')
          .run(tags, target.id, target.version).changes, 1);
        db.prepare('INSERT INTO receipts VALUES (?,?,?)').run(event.id, target.id, tags);
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); nativeError = error; throw error; }
      return loseReply ? { kind: 'UNKNOWN_COMMIT', effect: 'UNKNOWN' }
        : { kind: 'SUCCESS', value: { changed: true }, effect: 'CONFIRMED' };
    },
  } });
  if (native) assert.equal(native.diagnostic, null);
  return {
    async resume(signal) {
      if (!native || !authorized(loadPlan(db).actor) || openClaim()) return { status: 'BLOCKED', processed: 0 };
      const active = await freshSelection();
      assert.equal(pin(active, semantics), plan.selection);
      const real = prepareMiniApp(active.manifestBytes, active.artifacts, { [hook]: native.boundModel }, active.params);
      assert.equal(real.bundleDigest, active.bundleDigest);
      assert.equal(real.configDigest, active.configDigest);
      return runReviewedEffects({ deadline, signal, maxTargets: plan.changes.length,
        authorize: () => authorized(loadPlan(db).actor),
        claim() {
          assert.ok(authorized(loadPlan(db).actor));
          assert.equal(openClaim(), undefined);
          const target = plan.changes.find(({ id }) => !claims.all().some(row => row.id === id));
          if (!target) return null;
          const key = `reviewed-${target.id}`;
          db.prepare("INSERT INTO claims VALUES (?,?,'OPEN')").run(key, target.id);
          return { key, target };
        },
        async dispatch({ key, target }) {
          assert.equal(pin(await freshSelection(), semantics), plan.selection);
          const record = annotation(db, target.id);
          if (!record || record.version !== target.version || record.tags !== json(target.before) || record.yellow !== Number(target.yellow))
            return { classification: 'STALE', effects: [] };
          dispatches++;
          const outcome = await invokeProgram(real.hooks[hook], { yellow: record.yellow === 1 }, {
            event: { id: key, source: target.id }, requestKey: target, bindings: {}, deadline,
          });
          assert.equal(outcome.configDigest, target.configDigest);
          return outcome;
        },
        settle({ key, target }, outcome) {
          if (outcome.classification !== 'STALE' &&
              (outcome.classification !== 'COMPLETED' || outcome.effects.length !== 1 || !hasReceipt(db, key, target)))
            return 'UNRESOLVED';
          assert.equal(closeClaim.run(key).changes, 1);
          cancel?.abort();
          return 'SETTLED';
        },
      });
    },
    reconcile() {
      assert.equal(dispatchEnabled, false);
      db.exec('BEGIN IMMEDIATE');
      try {
        assert.ok(authorized(loadPlan(db).actor));
        const claim = openClaim();
        const target = claim && plan.changes.find(({ id }) => id === claim.id);
        const matches = target && claim.key === `reviewed-${target.id}` && hasReceipt(db, claim.key, target);
        if (matches) assert.equal(closeClaim.run(claim.key).changes, 1);
        db.exec('COMMIT');
        return matches ? claim.key : false;
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
  };
}

async function confirm(db, actor, decisionDigest, currentSelection, semantics = host.semantics) {
  const journal = sqliteStore(db);
  const version = journal.read()?.version;
  const current = await currentSelection();
  db.exec('BEGIN IMMEDIATE');
  try {
    const { plan } = loadPlan(db);
    assert.ok(authorized(actor));
    assert.equal(journal.read()?.version, version, 'The approval snapshot changed before confirmation.');
    assert.equal(pin(current, semantics), plan.selection);
    const accepted = db.prepare('UPDATE plan SET actor=? WHERE id=1 AND actor IS NULL AND digest=?')
      .run(actor, decisionDigest).changes === 1;
    db.exec('COMMIT');
    return accepted;
  } catch (error) { db.exec('ROLLBACK'); throw error; }
}

async function initialRun(file, temp) {
using db = new DatabaseSync(file);
const { studio, selected, reviewedDigest, changes, targetId, incomplete, substitute, reconfigured,
  compatibleSdk, compatibleSemantics } = await preparePlan(db);
const confirmPlan = (actor, decision, select = () => studio.selected(), semantics) => confirm(db, actor, decision, select, semantics);
assert.deepEqual(await runner(db, { dispatchEnabled: true }).resume(), { status: 'BLOCKED', processed: 0 });
assert.equal(claimCount(db), 0);
assert.equal(receiptCount(db), 0);
await assert.rejects(confirmPlan('someone-else', reviewedDigest));
assert.equal(await confirmPlan(session.actor, encode(incomplete)), false);
await assert.rejects(confirmPlan(session.actor, reviewedDigest, async () => substitute));
await assert.rejects(confirmPlan(session.actor, reviewedDigest, async () => reconfigured));
await assert.rejects(confirmPlan(session.actor, reviewedDigest, () => compatibleSdk.selected(), compatibleSemantics));
now = deadline.expiresAtMs;
await assert.rejects(confirmPlan(session.actor, reviewedDigest));
now = 0;
canRead = false;
await assert.rejects(confirmPlan(session.actor, reviewedDigest));
canRead = true;
const beforeConfirmation = join(temp, 'before-confirmation.sqlite');
await backup(db, beforeConfirmation);
{
  using changedDb = new DatabaseSync(beforeConfirmation);
  const changedSdk = openStudio(changedDb, offlineProvider);
  await assert.rejects(confirm(changedDb, session.actor, reviewedDigest, async () => {
    const current = await changedSdk.selected();
    const before = await changedSdk.read(session);
    await changedSdk.command(session, { action: 'disable', version: before.version, operationId: 'disable-before-confirmation' });
    return current;
  }), /The approval snapshot changed before confirmation/);
  assert.equal(loadPlan(changedDb).actor, null);
  assert.equal(claimCount(changedDb), 0);
  assert.equal(receiptCount(changedDb), 0);
}
const decisions = await Promise.all([
  confirmPlan(session.actor, reviewedDigest),
  confirmPlan(session.actor, reviewedDigest),
]);
assert.equal(decisions.filter(Boolean).length, 1);
await assert.rejects(runner(db, { dispatchEnabled: true, selection: async () => substitute }).resume());
await assert.rejects(runner(db, { dispatchEnabled: true, selection: async () => reconfigured }).resume());
await assert.rejects(runner(db, { dispatchEnabled: true, semantics: compatibleSemantics }).resume());
assert.equal(dispatches, 0);
assert.equal(claimCount(db), 0);
assert.equal(receiptCount(db), 0);

// Change selection in a copy after the native adapter's read, but before its transaction.
const changedSelectionFile = join(temp, 'selection-changed.sqlite');
await backup(db, changedSelectionFile);
{
  using changedDb = new DatabaseSync(changedSelectionFile);
  const changedSdk = openStudio(changedDb, offlineProvider);
  let reads = 0;
  const changed = runner(changedDb, { dispatchEnabled: true, async selection() {
    const current = await changedSdk.selected();
    if (++reads === 3) {
      const before = await changedSdk.read(session);
      await changedSdk.command(session, { action: 'disable', version: before.version, operationId: 'disable-before-write' });
    }
    return current;
  } });
  assert.deepEqual(await changed.resume(), { status: 'UNRESOLVED', processed: 0 });
  assert.equal(reads, 3);
  assert.equal(await changedSdk.selected(), null);
  assert.equal(receiptCount(changedDb), 0);
  assert.equal(annotation(changedDb, targetId).tags, '["reading"]');
  assert.equal(nativeError?.message.split('\n')[0], 'The approval snapshot changed before apply.');
  assert.equal(dispatches, 1);
  dispatches = 0;
  nativeError = undefined;
}
db.prepare('UPDATE annotations SET version=version+1 WHERE id=?').run(`${targetId}-stale`);
db.prepare('INSERT INTO annotations VALUES (?,?,?,?)').run('new-match', Number(!nonYellow), '[]', 1);

const cancel = new AbortController();
const started = runner(db, { dispatchEnabled: true, ...(nonYellow ? { cancel } : { loseReply: true }) });
const first = await started.resume(cancel.signal);
if (nativeError) throw nativeError;
assert.deepEqual(first, nonYellow ? { status: 'CANCELLED', processed: 1 }
  : { status: 'UNRESOLVED', processed: 0 });
assert.equal(receiptCount(db), 1);
assert.equal(dispatches, 1);
return { selected, changes, firstRun: first.status, dispatches };
}

async function restart(file) {
using db = new DatabaseSync(file);
const { plan: { changes } } = loadPlan(db);
const [{ id: targetId }] = changes;
const recovery = runner(db, { dispatchEnabled: false });
assert.deepEqual(await recovery.resume(), { status: 'BLOCKED', processed: 0 });
 const originalKey = `reviewed-${targetId}`;
 let reconciledKey = null;
 if (!nonYellow) {
  const claim = db.prepare('SELECT key,id,state FROM claims WHERE state=?').get('OPEN');
  assert.deepEqual({ ...claim }, { key: originalKey, id: targetId, state: 'OPEN' });
  const receipt = db.prepare('SELECT key,id,tags FROM receipts WHERE key=?').get(originalKey);
  assert.deepEqual({ ...receipt }, { key: originalKey, id: targetId, tags: json(changes[0].after) },
    'The untouched original receipt must match the reviewed change.');

  const backupFile = join(dirname(file), 'invalid-receipt.sqlite');
  await backup(db, backupFile);
  {
    using invalidDb = new DatabaseSync(backupFile);
    const invalidRecovery = runner(invalidDb, { dispatchEnabled: false });
    invalidDb.prepare('DELETE FROM receipts WHERE key=?').run(originalKey);
    assert.equal(invalidRecovery.reconcile(), false);
    assert.deepEqual(await runner(invalidDb, { dispatchEnabled: true }).resume(), { status: 'BLOCKED', processed: 0 });
    invalidDb.prepare('INSERT INTO receipts VALUES (?,?,?)').run(originalKey, targetId, '[]');
    assert.equal(invalidRecovery.reconcile(), false);
    assert.deepEqual(await runner(invalidDb, { dispatchEnabled: true }).resume(), { status: 'BLOCKED', processed: 0 });
    assert.equal(invalidDb.prepare('SELECT state FROM claims WHERE key=?').get(originalKey).state, 'OPEN');
  }

  reconciledKey = recovery.reconcile();
  assert.equal(reconciledKey, originalKey);
}
assert.equal(recovery.reconcile(), false);
assert.equal(dispatches, 0);
assert.equal(await runner(db, { dispatchEnabled: true }).resume().then(result => result.processed), 2);
if (nativeError) throw nativeError;
assert.equal(dispatches, 1);
const receipts = db.prepare('SELECT key,id,tags FROM receipts ORDER BY rowid').all().map(row => ({ ...row }));
assert.deepEqual(receipts, changes.slice(0, 2).map(({ id, after }) => ({ key: `reviewed-${id}`, id, tags: json(after) })));
assert.deepEqual(db.prepare('SELECT id FROM annotations WHERE tags LIKE ? AND id NOT LIKE ? ORDER BY rowid')
  .all('%"evidence"%', '%-tagged').map(row => row.id), changes.slice(0, 2).map(row => row.id));
for (const { id, version } of changes.slice(0, 2)) assert.equal(annotation(db, id).version, version + 1);
assert.equal(annotation(db, `${targetId}-stale`).tags, '[]');
assert.equal(annotation(db, 'new-match').tags, '[]');
return { pid: process.pid, dispatches, reconciledKey, receipts };
}

const restartIndex = process.argv.indexOf('--restart');
if (restartIndex !== -1) {
  console.log(JSON.stringify(await restart(process.argv[restartIndex + 1])));
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const temp = mkdtempSync(join(tmpdir(), 'paper-authored-action-'));
  try {
    const file = join(temp, 'paper.sqlite');
    const { selected, changes, firstRun, dispatches: firstDispatches } = await initialRun(file, temp);
    const args = [fileURLToPath(import.meta.url), '--restart', file];
    if (nonYellow) args.push('--non-yellow');
    const recovered = JSON.parse(execFileSync(process.execPath, args, { encoding: 'utf8', timeout: 10000 }));
    assert.notEqual(recovered.pid, process.pid);
    console.log(JSON.stringify({ text, bundleDigest: selected.bundleDigest, configDigest: selected.configDigest,
      checked: 3, previewed: changes.map(({ id }) => id), previewWrites: 0, duplicateConfirmAccepted: false,
      rejectedDrift: ['bundle', 'configuration', 'compatible semantics'], lateDisableConfirmed: false, lateDisableWrites: 0,
      firstRun, restartedInNewProcess: true,
      dispatches: firstDispatches + recovered.dispatches, reconciledKey: recovered.reconciledKey, receipts: recovered.receipts }));
  } finally {
    rmSync(temp, { recursive: true });
  }
}

export { host, providerFor, requestText };
