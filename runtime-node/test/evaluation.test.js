import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bindModel, prepareProgram, invokeProgram } from '../src/index.js';
import { canonicalBytes } from '../src/canonical.js';

const bytes = name => readFileSync(new URL(`../../conformance/keir-4/evaluation/${name}`, import.meta.url));
const adapter = invoke => ({ version: '1', mode: 'simulation', keyType: 'example.ReviewKey', invoke });
const adapters = read => ({
  'review.get': adapter(read),
  'review.set': adapter(() => assert.fail('unexpected write')),
});
const { cases } = JSON.parse(bytes('cases.json'));

for (const row of cases) test(`evaluation: ${row.id}`, async () => {
  let calls = 0, call;
  const key = Object.freeze({});
  const binding = bindModel(bytes('dcm.json'), adapters((args, host, remaining, context) => {
    calls++;
    call = { args: { ...args }, host: { ...host }, remaining, context };
    return row.reply;
  }));
  assert.equal(binding.diagnostic, null);
  const preparation = prepareProgram(bytes('artifact.json'), binding.boundModel);
  assert.equal(preparation.diagnostic, null);
  const outcome = await invokeProgram(preparation.prepared, row.id === 'invalid-input' ? {} : { id: 'item1' }, {
    bindings: row.id === 'missing-actor' ? {} : { actor: 'user1' },
    deadline: { clock: { nowMs: () => 10 }, expiresAtMs: row.id === 'expired' ? 10 : 1010 },
    requestKey: key, event: { id: 'request1', source: row.id === 'invalid-event-source' ? true : 'item1' },
  });
  assert.equal(outcome.classification, row.classification);
  assert.deepEqual(outcome.result, row.result);
  assert.deepEqual(outcome.error, row.error);
  assert.deepEqual(outcome.effects, []);
  assert.equal(calls, row.calls);
  if (call) {
    assert.deepEqual(call.args, { id: 'item1' });
    assert.deepEqual(call.host, { actor: 'user1' });
    assert.deepEqual(call.context.event, { id: 'request1', source: 'item1' });
    assert.equal(call.context.requestKey, key);
    assert.ok(call.remaining > 0 && call.remaining <= 1000);
  }
  const events = ['INVOCATION_START'];
  if (calls === 1) events.push('STEP_START', 'CALL_DISPATCHED');
  if (row.result) events.push('CALL_SUCCEEDED', 'RETURNED');
  events.push('TERMINATED');
  assert.deepEqual(outcome.trace.map(event => event.event), events);
});

test('evaluation pins both hooks, retains no-call plans and rejects forbidden calls', async () => {
  const implementations = adapters(() => assert.fail('unexpected read'));
  const binding = bindModel(bytes('dcm.json'), implementations);
  assert.equal(binding.diagnostic, null);
  for (const file of ['artifact.json', 'sibling-artifact.json']) {
    assert.equal(prepareProgram(bytes(file), binding.boundModel).diagnostic, null);
    const old = { ...JSON.parse(bytes(file)), compiler: 'keir-compiler-java/0.5.0' };
    assert.equal(prepareProgram(canonicalBytes(old), binding.boundModel).diagnostic.code, 'PIN_MISMATCH');
  }
  const forged = { ...JSON.parse(bytes('sibling-artifact.json')), entrypoint: 'Review' };
  assert.equal(prepareProgram(canonicalBytes(forged), binding.boundModel).diagnostic.code, 'ENTRY_GRANT_DENIED');
  const repeated = JSON.parse(bytes('artifact.json'));
  repeated.steps.unshift({ ...repeated.steps[0], id: 'first' });
  assert.equal(prepareProgram(canonicalBytes(repeated), binding.boundModel).diagnostic.code, 'ENTRY_GRANT_DENIED');
  const withoutCalls = prepareProgram(bytes('local-artifact.json'), binding.boundModel);
  assert.equal(withoutCalls.diagnostic, null);
  const local = await invokeProgram(withoutCalls.prepared, { id: 'item1' }, {
    bindings: {}, deadline: { clock: { nowMs: () => 10 }, expiresAtMs: 1010 },
    requestKey: {}, event: { id: 'request1', source: 'item1' },
  });
  assert.equal(local.classification, 'COMPLETED');
  assert.deepEqual(local.result, { show: true });
  assert.deepEqual(local.effects, []);
  const quote = name => readFileSync(new URL(`../../examples/numeric/quote/${name}`, import.meta.url));
  const legacy = bindModel(quote('dcm.json'), {});
  assert.equal(legacy.diagnostic, null);
  const relabeled = { ...JSON.parse(quote('artifact.json')), compiler: 'keir-compiler-java/0.6.0' };
  assert.equal(prepareProgram(canonicalBytes(relabeled), legacy.boundModel).diagnostic.code, 'PIN_MISMATCH');

  const dcm = bytes('dcm.json').toString();
  for (const invalid of [dcm.replace('"ON_READ"', '"BEFORE_COMMIT"'), dcm.replace('"keir-dcm/4"', '"keir-dcm/3"'),
    dcm.replace('"placement": "ON_READ"', '"placement": "ON_READ", "effectGrant": 1')]) {
    assert.equal(bindModel(Buffer.from(invalid), implementations).diagnostic.code, 'ADMISSION_INVALID');
  }
});
