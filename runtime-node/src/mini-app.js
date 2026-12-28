import { canonicalBytes, digest, parseCanonical } from './canonical.js';
import { prepareProgram } from './index.js';
import { LIMITS, shape } from './validation.js';

const format = 'keir-mini-app/1';
const maxEvidenceBytes = 32_000;
const hookId = /^[A-Za-z][A-Za-z0-9.]{0,99}$/;
const pin = /^sha256:[a-f0-9]{64}$/;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const exact = (value, fields) => object(value) && Object.keys(value).length === fields.length
  && fields.every(field => Object.hasOwn(value, field));

// Admission prepares every hook, without invocation authority or a dispatch order.
export function prepareMiniApp(manifestBytes, artifacts, models, params) {
  if (arguments.length !== 3 && arguments.length !== 4) throw new Error('Invalid mini-app binding');
  if (!(manifestBytes instanceof Uint8Array) || manifestBytes.byteLength > 4096)
    throw new Error('Invalid mini-app manifest');
  const bytes = Buffer.from(manifestBytes);
  const manifest = parseCanonical(bytes, 4096, 2);
  if (!exact(manifest, ['format', 'hooks']) || manifest.format !== format || !object(manifest.hooks))
    throw new Error('Invalid mini-app manifest');
  const hooks = Object.keys(manifest.hooks);
  if (!hooks.length || hooks.length > 8)
    throw new Error('Invalid mini-app hook set');
  shape(artifacts, hooks, '/miniApp/artifacts');
  shape(models, hooks, '/miniApp/models');
  const prepared = {};
  let configDigest;
  for (const hook of hooks) {
    const artifact = artifacts[hook], expected = manifest.hooks[hook];
    if (!hookId.test(hook) || typeof expected !== 'string' || !pin.test(expected)
        || !(artifact instanceof Uint8Array) || artifact.byteLength > LIMITS.artifactBytes)
      throw new Error('Invalid mini-app binding');
    const snapshot = Buffer.from(artifact);
    if (digest(snapshot) !== expected || parseCanonical(snapshot, LIMITS.artifactBytes).entrypoint !== hook)
      throw new Error('Invalid mini-app binding');
    const result = arguments.length === 4
      ? prepareProgram(snapshot, models[hook], params) : prepareProgram(snapshot, models[hook]);
    if (!result.prepared || (configDigest !== undefined && result.configDigest !== configDigest))
      throw new Error('Invalid mini-app binding');
    configDigest = result.configDigest;
    Object.defineProperty(prepared, hook, { value: result.prepared, enumerable: true });
  }
  return Object.freeze({ bundleDigest: digest(bytes), hooks: Object.freeze(prepared), ...(configDigest && { configDigest }) });
}

// Hosts provide closed, canonical facts; only explicitly known observations can pass.
export function compareMiniApp(expected, observed) {
  try {
    canonicalBytes(expected, maxEvidenceBytes);
    canonicalBytes(observed, maxEvidenceBytes);
    const envelope = value => exact(value, ['bundleDigest', 'caseDigest', 'rows'])
      && [value.bundleDigest, value.caseDigest].every(id => typeof id === 'string' && pin.test(id))
      && Array.isArray(value.rows) && value.rows.length > 0 && value.rows.length <= 64;
    if (!envelope(expected) || !envelope(observed) || expected.bundleDigest !== observed.bundleDigest
        || expected.caseDigest !== observed.caseDigest || expected.rows.length !== observed.rows.length) return { status: 'REJECT' };
    const steps = new Set();
    let mismatch = -1, unknown = -1;
    for (const [index, row] of expected.rows.entries()) {
      const actual = observed.rows[index];
      if (!exact(row, ['step', 'facts']) || typeof row.step !== 'string' || !hookId.test(row.step)
          || steps.has(row.step) || !object(row.facts) || !Object.keys(row.facts).length
          || !object(actual) || actual.step !== row.step) return { status: 'REJECT' };
      steps.add(row.step);
      if (actual.state === 'KNOWN' && exact(actual, ['step', 'state', 'facts']) && object(actual.facts)) {
        if (mismatch === -1 && !canonicalBytes(row.facts).equals(canonicalBytes(actual.facts))) mismatch = index;
      } else if (actual.state === 'UNKNOWN' && exact(actual, ['step', 'state'])) {
        if (unknown === -1) unknown = index;
      } else return { status: 'REJECT' };
    }
    return mismatch !== -1 ? { status: 'FAIL', row: mismatch }
      : unknown !== -1 ? { status: 'INCONCLUSIVE', row: unknown } : { status: 'PASS' };
  } catch {
    return { status: 'REJECT' };
  }
}
