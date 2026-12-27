// Copied into the isolated teaching host by the release verifier.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { createCompiler } from '@keir/authoring/compiler';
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
  const host = {
    id: 'smoke', discover: () => ({ snapshot: 'test', status: 'COMPLETE', entries: [] }),
    semantics: () => null, isolation: () => ({ initial: {}, operations: [] }),
  };
  const provider = { reserveMicros: 1, maxMicros: 1, async complete(request) {
    assert.match(request.instructions, /Keir/);
    return { calls: [], text: 'No operations are available.', usage: { inputTokens: 1, outputTokens: 1 } };
  } };
  const authoring = createAuthoring({ host, provider, store: sqliteStore(db) });
  const session = { actor: 'example', sessionId: 'browser', authorize() {} };
  const state = await authoring.command(session, { action: 'send', version: 0, operationId: 'one', text: 'What can I do?' });
  assert.equal(state.messages.at(-1).text, 'No operations are available.');
  assert.equal(state.proposal, undefined);
} finally {
  db.close();
}
