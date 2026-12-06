import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { bindModel } from '@keir/runtime-node';
import { compareMiniApp, prepareMiniApp } from '@keir/runtime-node/mini-app';

const { admission, expected, vectors } = JSON.parse(readFileSync(
  new URL('../../conformance/mini-app/observations.json', import.meta.url)));

// The manifests below contain only ASCII fields already in canonical key order.
const manifestBytes = manifest => Buffer.from(JSON.stringify(manifest));

test('mini-app admits a complete exact bundle', () => {
  const artifacts = {}, models = {};
  for (const [hook, name] of [['BeforeOperation', 'guard'], ['InventoryArrived', 'inventory']]) {
    const bytes = readFileSync(new URL(`../../conformance/keir-3/dcm-${name}.json`, import.meta.url));
    const { capabilities, hostKey } = JSON.parse(bytes);
    const implementations = Object.fromEntries(Object.entries(capabilities).map(([id, capability]) => [id, {
      version: capability.version, mode: 'simulation', keyType: hostKey.type,
      invoke() { assert.fail('Admission must not dispatch'); },
    }]));
    models[hook] = bindModel(bytes, implementations).boundModel;
    artifacts[hook] = readFileSync(new URL(`../../conformance/keir-3/artifact-${name}.json`, import.meta.url));
  }
  const manifest = manifestBytes(admission.manifest);
  const bundle = prepareMiniApp(manifest, artifacts, models);
  assert.equal(bundle.bundleDigest, admission.bundleDigest);
  assert.deepEqual(Object.keys(bundle.hooks), Object.keys(admission.manifest.hooks));
  assert.throws(() => prepareMiniApp(manifest, { ...artifacts, BeforeOperation: artifacts.InventoryArrived }, models));
  assert.throws(() => prepareMiniApp(manifest, artifacts, { ...models, BeforeOperation: models.InventoryArrived }));
  assert.throws(() => prepareMiniApp(manifest, { BeforeOperation: artifacts.BeforeOperation }, models));
  assert.throws(() => prepareMiniApp(manifest, { ...artifacts, [Symbol('extra')]: true }, models));
  let reads = 0;
  const accessor = { ...models, get BeforeOperation() { reads++; return models.BeforeOperation; } };
  assert.throws(() => prepareMiniApp(manifest, artifacts, accessor));
  assert.equal(reads, 0);
  const duplicate = Buffer.from(manifest.toString().replace('"BeforeOperation":', '"BeforeOperation":"duplicate","BeforeOperation":'));
  assert.throws(() => prepareMiniApp(duplicate, artifacts, models));
  const wrongHook = manifestBytes({ ...admission.manifest, hooks: { Other: admission.manifest.hooks.BeforeOperation } });
  assert.throws(() => prepareMiniApp(wrongHook, { Other: artifacts.BeforeOperation }, { Other: models.BeforeOperation }));
  const prototype = manifestBytes({ ...admission.manifest, format: 'keir-mini-app-prototype/1' });
  assert.throws(() => prepareMiniApp(prototype, artifacts, models));
});

test('mini-app compares ordered host observations', () => {
  for (const { name, rows, expectedRows = expected.rows, status, row } of vectors) {
    assert.deepEqual(compareMiniApp({ ...expected, rows: expectedRows }, { ...expected, rows }),
      { status, ...(row !== undefined && { row }) }, name);
  }
  assert.deepEqual(compareMiniApp(expected, { ...expected, caseDigest: expected.bundleDigest }), { status: 'REJECT' });
  assert.deepEqual(compareMiniApp(expected, { ...expected, bundleDigest: expected.caseDigest }), { status: 'REJECT' });
  for (const count of [64, 65]) {
    const rows = Array.from({ length: count }, (_, i) => ({ step: `step${i}`, facts: { ok: true } }));
    const actual = rows.map(row => ({ ...row, state: 'KNOWN' }));
    assert.deepEqual(compareMiniApp({ ...expected, rows }, { ...expected, rows: actual }),
      { status: count === 64 ? 'PASS' : 'REJECT' }, `row limit: ${count}`);
  }
  const rows = [{ step: 'first', facts: { text: 'a'.repeat(32_000) } }];
  assert.deepEqual(compareMiniApp({ ...expected, rows }, expected), { status: 'REJECT' });
});
