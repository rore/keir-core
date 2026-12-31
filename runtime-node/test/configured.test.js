import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { canonicalBytes, digest } from '../src/canonical.js';
import { bindModel, invokeProgram, prepareProgram } from '../src/index.js';
import { prepareMiniApp } from '../src/mini-app.js';

const bytes = name => readFileSync(new URL(`../../conformance/settings/${name}.json`, import.meta.url));
const read = name => JSON.parse(bytes(name));
const dcm = bytes('dcm');
const binding = bindModel(dcm, {});
assert.equal(binding.diagnostic, null);
const artifacts = { Review: bytes('review-artifact'), Summary: bytes('summary-artifact') };
const models = { Review: binding.boundModel, Summary: binding.boundModel };
const manifest = entries => canonicalBytes({ format: 'keir-mini-app/1',
  hooks: Object.fromEntries(Object.entries(entries).map(([key, value]) => [key, digest(value)])) });
const invocation = () => ({ bindings: {}, deadline: { clock: { nowMs: () => 10 }, expiresAtMs: 1010 },
  requestKey: {}, event: { id: 'request1', source: 'item1' } });

test('each configured hook reports the exact immutable settings used', async () => {
  const snapshots = {};
  for (const name of ['defaults', 'empty', 'later']) {
    const scenario = read(name);
    const { params, input } = scenario.given;
    const bundle = prepareMiniApp(manifest(artifacts), artifacts, models, params);
    snapshots[name] = bundle;
    assert.equal(bundle.configDigest, scenario.expect.outcome.configDigest);
    params.excluded.push('someday');
    for (const hook of Object.values(bundle.hooks)) {
      assert.deepEqual(await invokeProgram(hook, input, invocation()), scenario.expect.outcome);
    }
  }
  assert.equal(snapshots.defaults.bundleDigest, snapshots.empty.bundleDigest);
  assert.notEqual(snapshots.empty.configDigest, snapshots.later.configDigest);
  const expired = await invokeProgram(snapshots.empty.hooks.Review, { project: 'someday' },
    { ...invocation(), deadline: { clock: { nowMs: () => 10 }, expiresAtMs: 10 } });
  assert.equal(expired.classification, 'LIMIT_EXCEEDED');
  assert.equal(expired.configDigest, snapshots.empty.configDigest);
});

test('configured preparation rejects missing values, invalid settings, and mixed schemas', () => {
  const model = binding.boundModel;
  const values = read('defaults').given.params;
  assert.equal(prepareProgram(artifacts.Review, model).diagnostic.code, 'ADMISSION_INVALID');
  for (const invalid of [{}, { ...values, extra: true }, { ...values, excluded: [true] },
    { ...values, enabled: 'true' }, { ...values, mode: 'unknown' }, { ...values, note: 'é'.repeat(129) },
    { ...values, excluded: Array(9).fill('someday') }]) {
    assert.ok(prepareProgram(artifacts.Review, model, invalid).diagnostic);
  }
  for (const compiler of ['keir-compiler-java/0.7.0', 'keir-compiler-java/0.8.0']) {
    const crossed = { ...read('review-artifact'), compiler };
    assert.equal(prepareProgram(canonicalBytes(crossed), model, values).diagnostic.code, 'PIN_MISMATCH');
  }
  const changed = read('summary-artifact');
  changed.params.defaults.note = 'changed';
  const changedDefaults = { ...artifacts, Summary: canonicalBytes(changed) };
  assert.throws(() => prepareMiniApp(manifest(changedDefaults), changedDefaults, models, values));
  const otherDcm = read('dcm');
  otherDcm.types.ProjectIds.maxItems = 7;
  changed.params.defaults.note = '';
  changed.modelRef.digest = digest(canonicalBytes(otherDcm));
  const changedList = { ...artifacts, Summary: canonicalBytes(changed) };
  const otherModel = bindModel(canonicalBytes(otherDcm), {}).boundModel;
  assert.throws(() => prepareMiniApp(manifest(changedList), changedList, { ...models, Summary: otherModel }, values));
  const plain = name => readFileSync(new URL(`../../conformance/evaluation/${name}.json`, import.meta.url));
  const adapter = { version: '1', mode: 'simulation', keyType: 'example.ReviewKey', invoke: () => assert.fail('dispatch') };
  const unconfigured = bindModel(plain('dcm'), { 'review.get': adapter, 'review.set': adapter }).boundModel;
  const plainArtifact = plain('local-artifact');
  assert.equal(prepareProgram(plainArtifact, unconfigured).diagnostic, null);
  assert.equal(prepareProgram(plainArtifact, unconfigured, values).diagnostic.code, 'ADMISSION_INVALID');
  assert.equal(prepareProgram(artifacts.Review, unconfigured).diagnostic.code, 'ARTIFACT_INVALID');
});
