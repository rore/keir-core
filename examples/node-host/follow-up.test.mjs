import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');

test('the extension and its compiled artifact name the same model', () => {
  const { modelRef } = JSON.parse(read('examples/node-host/follow-up/artifact.json'));
  assert.equal(modelRef.format, JSON.parse(read('examples/node-host/follow-up/dcm.json')).format);
  assert.ok(read('examples/node-host/follow-up/source.yaml').includes(modelRef.digest));
});

test('installed runtime runs the direct follow-up host', () => {
  const output = execFileSync(process.execPath, ['examples/node-host/follow-up/run.mjs'], {
    cwd: root,
    encoding: 'utf8',
    timeout: 10_000
  });
  assert.deepEqual(output.trimEnd().split(/\r?\n/), [
    'task1 CREATED CONFIRMED | Follow up',
    'task2 NO_OP -',
    'task3 UNCERTAIN UNKNOWN'
  ]);
});
