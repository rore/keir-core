import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bindModel, invokeProgram, prepareProgram } from '../src/index.js';
import { canonicalBytes } from '../src/canonical.js';

const read = name => readFileSync(new URL('../../conformance/core/' + name, import.meta.url));
const cases = [
  { model: 'dcm.json', artifact: 'artifact.json', scenario: 'main/normal', calls: ['tasks.get', 'tasks.create'] },
  { model: 'dcm-guard.json', artifact: 'artifact-guard-input.json', scenario: 'guard-input/guard-input-allow', calls: [] },
];
function binding(row, key, calls) {
  const bytes = read(row.model), model = JSON.parse(bytes);
  return bindModel(bytes, Object.fromEntries(Object.entries(model.capabilities).map(([id, cap]) => [id, {
    version: cap.version, mode: 'simulation', keyType: model.hostKey.type,
    invoke(_args, _bindings, _remaining, context) {
      assert.equal(context.requestKey, key); calls.push(id);
      if (id === 'tasks.get') return { kind: 'SUCCESS', value: { id: 'task1', projectId: 'project1', status: 'COMPLETED' } };
      assert.equal(id, 'tasks.create');
      return { kind: 'SUCCESS', value: { id: 'task2' }, effect: 'CONFIRMED' };
    },
  }])));
}

test('the exact producer executes event and decision artifacts', async () => {
  for (const row of cases) {
    const bytes = read(row.artifact); assert.equal(JSON.parse(bytes).compiler, 'keir-compiler-java/0.9.0');
    const key = Object.freeze({}), calls = [], bound = binding(row, key, calls);
    assert.equal(bound.diagnostic, null);
    const prepared = prepareProgram(bytes, bound.boundModel); assert.equal(prepared.diagnostic, null);
    const scenario = JSON.parse(read('scenarios/' + row.scenario + '.json'));
    const outcome = await invokeProgram(prepared.prepared, scenario.given.input, {
      bindings: row.calls.length ? { actorId: 'user1' } : {}, requestKey: key,
      event: { id: 'event1', source: 'task1' }, deadline: { clock: { nowMs: () => 0 }, expiresAtMs: 1000 },
    });
    assert.deepEqual(outcome, scenario.expect.outcome); assert.deepEqual(calls, row.calls);
  }
});

test('every other producer and format fails before any dispatch', () => {
  for (const row of cases) {
    const calls = [], bound = binding(row, Object.freeze({}), calls), original = JSON.parse(read(row.artifact));
    const rejected = (change, code, path) => {
      const { prepared, diagnostic } = prepareProgram(canonicalBytes({ ...original, ...change }), bound.boundModel);
      assert.equal(prepared, null); assert.deepEqual([diagnostic.code, diagnostic.path], [code, path]);
    };
    for (const version of ['0.8.0', '0.9.1', '0.9.0-preview', '0.9.00', '0.10.0', '0.2.0'])
      rejected({ compiler: 'keir-compiler-java/' + version }, 'PIN_MISMATCH', '/artifact/compiler');
    for (const format of [1, 2, 3, 4, 5, 7]) {
      rejected({ format: 'keir-artifact/' + format }, 'ARTIFACT_INVALID', '/artifact/format');
      const model = { ...JSON.parse(read(row.model)), format: 'keir-dcm/' + format };
      assert.equal(bindModel(canonicalBytes(model), {}).diagnostic.code, 'ADMISSION_INVALID');
    }
    for (const change of [{ format: 'keir-dcm/5' }, { descriptorRecipe: 'keir-record-descriptors/2' }])
      rejected({ modelRef: { ...original.modelRef, ...change } }, 'ARTIFACT_INVALID', '/artifact/modelRef');
    assert.deepEqual(calls, []);
  }
});
