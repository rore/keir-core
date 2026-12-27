// Copied into the isolated teaching host by the release verifier.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { bindModel, invokeProgram } from '@keir/runtime-node';
import { prepareMiniApp } from '@keir/runtime-node/mini-app';
import { createCompiler } from '@keir/authoring/compiler';
import { json } from '@keir/authoring/identity';
import { loadPreparationPacket, readPackagedPreparationPacket } from '@keir/authoring/preparation-packet';

const example = process.argv[2];
for (const name of ['react', '@types/react']) {
  assert.equal(existsSync(resolve('node_modules', name)), false, `${name} is optional`);
}
const read = name => readFileSync(resolve(example, name));
const source = read('source.json'), dcmBytes = read('dcm.json'), artifact = read('artifact.json');
const invalid = Buffer.from('{');
const definition = {
  definitionId: 'stock', dcmBytes,
  pins: { compiler: 'keir-compiler-java/0.5.0', modelRef: { digest: 'sha256:' + createHash('sha256').update(dcmBytes).digest('hex') } },
};
const compiler = createCompiler({ modelBytes: dcmBytes }, { definitionForPins: () => definition });
const expected = { artifact, diagnostics: [] };
assert.deepEqual(await compiler.compile(source), expected);
const rejected = await compiler.compile(invalid);
assert.equal(rejected.artifact, null);
assert.equal(rejected.diagnostics[0].code, 'SYNTAX_INVALID');
assert.deepEqual(await compiler.compileBatch([{ source, definition }, { source: invalid, definition }]), [expected, rejected]);
const packet = await readPackagedPreparationPacket();
assert.ok(await loadPreparationPacket(packet));

const db = new DatabaseSync(':memory:');
try {
  const hook = 'BeforeRequest', domain = { id: 'example.request', version: '1' };
  const fields = values => ({ kind: 'record', fields: values });
  const dcm = { format: 'keir-dcm/4', domain, hostKey: { source: 'requestKey', type: 'example.RequestKey' },
    types: {
      EventId: { kind: 'nominal', base: 'String' }, ScopeId: { kind: 'nominal', base: 'String' },
      Decision: { kind: 'enum', values: ['ALLOW', 'DENY'] },
      Input: fields({ restricted: 'Boolean' }), Result: fields({ decision: 'Decision' }),
    },
    capabilities: {},
    entrypoints: { [hook]: { trigger: 'REQUEST', placement: 'BEFORE_COMMIT', input: 'Input', output: 'Result', effectGrant: 0,
      event: { idType: 'EventId', sourceType: 'ScopeId' },
      consumer: { id: 'example.request.decision', kind: 'DECISION', version: '1' } } },
  };
  const bytes = Buffer.from(json(dcm));
  const model = { digest: 'sha256:' + createHash('sha256').update(bytes).digest('hex'), domainId: domain.id, domainVersion: domain.version };
  const pins = { definitionId: 'request', hook, compiler: 'keir-compiler-java/0.5.0', modelDigest: model.digest, modelRef: model };
  const { format, capabilities, entrypoints, types } = dcm;
  const record = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  let catalogVersion = 'initial', allowDispatch = false, changeOnComplete = false, calls = 0;
  const bound = bindModel(bytes, {});
  assert.ok(bound.boundModel, JSON.stringify(bound.diagnostic));
  const host = {
    id: 'example.request',
    discover: () => ({ snapshot: catalogVersion, status: 'COMPLETE', entries: [{ model, format, domain, capabilities, entrypoints, types }] }),
    semantics: () => ({
      format: 'keir-host-semantics/1', version: 1, compatibleWith: [], incompatibleWith: [], domains: [domain],
      events: { [hook]: { label: 'Before a request', when: 'Before saving.', startedBy: 'A request.',
        input: 'Whether the request is restricted.', result: 'DENY blocks creation.', failure: 'Creation stops.' } },
      operations: {}, fields: { [`${hook}.restricted`]: { label: 'restricted request', values: { true: 'restricted', false: 'unrestricted' } } },
      relationships: [], limits: [],
    }),
    isolation: () => ({ initial: record({}), operations: [{ id: 'request.submit', description: 'Try a request without saving.',
      entrypoints: [hook], input: record({ restricted: { type: 'boolean' } }), observation: record({ decision: { enum: ['ALLOW', 'DENY'] } }) }] }),
    resolveDefinition: () => ({ dcmBytes: bytes, pins, definitionId: pins.definitionId }),
    async observeCase({ actor, target, initial, actions, caseDigest, manifestBytes, artifacts }) {
      assert.equal(actor, 'example');
      assert.equal(target, host.id);
      assert.deepEqual(initial, {});
      const bundle = prepareMiniApp(manifestBytes, artifacts, { [hook]: bound.boundModel });
      const rows = [], invocations = [];
      for (const action of actions) {
        const outcome = await invokeProgram(bundle.hooks[hook], action.args, {
          bindings: {}, requestKey: {}, event: { id: action.id, source: 'example' },
          deadline: { clock: { nowMs: () => Date.now() }, expiresAtMs: Date.now() + 1000 },
        });
        assert.equal(outcome.classification, 'COMPLETED');
        rows.push({ step: action.id, state: 'KNOWN', facts: outcome.result });
        invocations.push({ step: action.id, entrypoint: hook });
      }
      return { caseDigest, bundleDigest: bundle.bundleDigest, rows, invocations };
    },
  };
  const text = message => ({ calls: [], text: message, usage: { inputTokens: 2, outputTokens: 1 } });
  const provider = { async complete(request) {
    calls++;
    assert.match(request.instructions, /Keir/);
    if (request.toolResult) return text('The first checked offer is available.');
    const { currentContext, currentUserMessage } = JSON.parse(request.input);
    const { base, snapshot, unsavedProposal } = currentContext;
    if (currentUserMessage === 'Explain the offer') {
      assert.equal(unsavedProposal.cases[0].id, 'Restricted');
      assert.equal(unsavedProposal.programs[0].entrypoint, hook);
      assert.equal(currentContext.prior, undefined);
      return text('Restricted requests are refused.');
    }
    const cases = [['Restricted', true, 'DENY'], ['Ordinary', false, 'ALLOW']].map(([id, restricted, decision]) => ({
      id, initial: {}, actions: [{ id: 'Submit', operation: 'request.submit', args: { restricted }, facts: { decision } }],
    }));
    return { ...text(''), calls: [{ id: 'prepare', name: 'prepare_candidate', arguments: { candidate: {
      base, snapshot, agreement: { outcomes: ['Refuse restricted requests.'], exclusions: ['Do not save in a check.'] },
      programs: [{ model: model.digest, entrypoint: hook, domain, name: 'restricted-requests',
        steps: [{ id: 'restricted', let: { cel: 'input.restricted' } }],
        return: [{ name: 'decision', value: { cel: 'restricted ? "DENY" : "ALLOW"' } }] }],
      cases,
    } } }] };
  } };
  const checkpoints = [];
  const sqlite = sqliteStore(db);
  const store = { ...sqlite, async append(next, verify) {
    if (changeOnComplete && next.phase === 'COMPLETE') {
      assert.ok(next.proposal, 'The catalog changes after the offer is ready to save.');
      catalogVersion = 'changed-during-append';
    }
    const written = await sqlite.append(next, verify);
    if (written) checkpoints.push(next.phase);
    return written;
  } };
  const authoring = createAuthoring({ host, provider, store, beforeDispatch: () => allowDispatch });
  const session = { actor: 'example', sessionId: 'browser', authorize() {} };
  let state = await authoring.read(session), operation = 0;
  const act = async (action, text) => state = await authoring.command(session, {
    action, version: state.version, operationId: `op-${++operation}`, text,
  });
  await assert.rejects(act('send', 'Refuse restricted requests'), /DISPATCH_DENIED/);
  assert.equal(calls, 0);
  assert.deepEqual(checkpoints, [{ phase: 'ADMIT' }]);
  state = await authoring.read(session);
  allowDispatch = true;
  await act('disable');
  changeOnComplete = true;
  await assert.rejects(act('send', 'Refuse restricted requests'), /STALE_CONTEXT/);
  state = await authoring.read(session);
  assert.equal(state.proposal, undefined);
  assert.equal(state.messages.at(-1).role, 'user');
  changeOnComplete = false;
  catalogVersion = 'initial';
  await act('send', 'Refuse restricted requests');
  assert.ok(state.proposal);
  assert.deepEqual(checkpoints.find(item => item?.usage).usage, { inputTokens: 2, outputTokens: 1 });
  await act('send', 'Explain the offer');
  assert.equal(state.proposal, undefined);
  await assert.rejects(act('confirm'), /STALE_CONTEXT/);
  await act('send', 'Refuse restricted requests again');
  await act('confirm');
  const { revisionId, evidence, bundleDigest } = state.draft;
  assert.equal(evidence.passed, true);
  assert.equal(evidence.eligible, true);
  assert.equal(await authoring.selected(), null);
  await assert.rejects(act('activate'), /STALE_CONTEXT/);
  await act('approve');
  assert.equal(await authoring.selected(), null);
  catalogVersion = 'new';
  await assert.rejects(act('activate'), /STALE_CONTEXT/);
  catalogVersion = 'initial';
  await act('activate');
  const selected = await authoring.selected();
  assert.deepEqual([selected.revisionId, selected.evidenceId, selected.bundleDigest], [revisionId, evidence.id, bundleDigest]);
  await assert.rejects(authoring.command(session, { action: 'disable', operationId: 'old', version: state.version - 1 }), /STALE_CONTEXT/);
  // Changes to saved evidence refuse selection; disabling still works.
  const checkpoint = sqlite.read();
  const original = JSON.stringify(checkpoint);
  checkpoint.active.evidence.id = 'wrong';
  db.prepare('UPDATE authoring SET state=? WHERE version=?').run(JSON.stringify(checkpoint), state.version);
  await assert.rejects(authoring.selected(), /STALE_CONTEXT/);
  db.prepare('UPDATE authoring SET state=? WHERE version=?').run(original, state.version);
  await act('disable');
  assert.equal(await authoring.selected(), null);
} finally {
  db.close();
}
