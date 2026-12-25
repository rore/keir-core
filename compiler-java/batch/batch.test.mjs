// Needs Java 21 and a built compiler CLI JAR: KEIR_COMPILER_CLI_JAR, or the default Maven output.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath } from 'node:url';

const path = relative => fileURLToPath(new URL(relative, import.meta.url));
const compiler = process.env.KEIR_COMPILER_CLI_JAR ?? path('../target/keir-compiler-java-0.1.0-SNAPSHOT-cli.jar');
const java = process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', 'java') : 'java';
const directory = mkdtempSync(join(tmpdir(), 'keir-batch-test-')), batch = join(directory, 'batch.jar');
after(() => rmSync(directory, { recursive: true, force: true }));
execFileSync(process.execPath, [path('build.mjs'), compiler, batch], { stdio: 'inherit' });

const models = ['follow-up/dcm.json', '../numeric/quote/dcm.json'].map(name => readFileSync(path(`../../examples/node-host/${name}`)));
const source = readFileSync(path('../../examples/node-host/follow-up/source.yaml'));
const int = value => { const bytes = Buffer.alloc(4); bytes.writeInt32BE(value); return bytes; };
const document = bytes => [int(bytes.length), bytes];
const input = jobs => Buffer.concat([int(models.length), ...models.flatMap(document), int(jobs.length), ...jobs.flatMap(([model, bytes]) => [int(model), ...document(bytes)])]);
const file = (name, bytes) => { const target = join(directory, name); writeFileSync(target, bytes); return target; };
const run = bytes => spawnSync(java, ['-cp', [compiler, batch].join(delimiter), 'dev.keir.compiler.batch.BatchCli', file('batch.input', bytes)]);

test('each result matches the CLI, in order, and a rejected source leaves its neighbors alone', () => {
  const jobs = [[0, source], [0, Buffer.from('{')], [1, source], [0, Buffer.from(JSON.stringify({ ['x'.repeat(20_000)]: 1 }))], [0, source]];
  const { status, stdout, stderr } = run(input(jobs));
  assert.equal(status, 0);
  assert.equal(stderr.length, 0);
  let at = 0;
  const read = size => stdout.subarray(at, at += size), seen = [];
  for (const [model, bytes] of jobs) {
    const single = spawnSync(java, ['-jar', compiler, file('one.source', bytes), file('one.model', models[model])]);
    const kind = read(4).readInt32BE(), result = read(read(4).readInt32BE());
    seen.push(kind);
    if (kind === 0) assert.deepEqual(result, single.stdout);
    else {
      assert.equal(single.status, 1);
      const [{ code, path }] = JSON.parse(single.stderr);
      if (kind === 1) assert.equal(result.toString(), `${code}\n${path}`);
      else assert.equal(result.length, 0);
    }
  }
  assert.equal(read(4).readInt32BE(), jobs.length);
  assert.equal(at, stdout.length);
  assert.deepEqual(seen, [0, 1, 1, 2, 0]);
});

test('input outside the format or its limits gives no results', () => {
  const good = input([[0, source]]);
  for (const bytes of [Buffer.alloc(0), good.subarray(0, -1), Buffer.concat([good, Buffer.from('x')]), input([]), input([[2, source]]), input([[-1, source]]),
    input([[0, Buffer.alloc(65_537)]]), Buffer.concat([int(8_193), good])]) {
    const { status, stdout } = run(bytes);
    assert.equal(status, 2);
    assert.equal(stdout.length, 0);
  }
});
