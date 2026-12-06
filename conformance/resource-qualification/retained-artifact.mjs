import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canonicalBytes, digest } from '../../runtime-node/src/canonical.js';

// The retained nonnumeric profile changes the envelope, not the compiled program.
export function retainedArtifact(path) {
  const bytes = readFileSync(`${path}.json`);
  assert.equal(digest(bytes), readFileSync(`${path}.sha256`, 'ascii').trim(), path);
  const historical = JSON.parse(bytes);
  assert.equal(historical.compiler, 'keir-compiler-java/0.4.0');
  assert.equal(historical.format, 'keir-artifact/3');
  return canonicalBytes({ ...historical, compiler: 'keir-compiler-java/0.5.0', format: 'keir-artifact/4' });
}
