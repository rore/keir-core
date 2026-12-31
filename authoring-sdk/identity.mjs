import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { bindModel } from '@keir/runtime-node';
import { digest, json } from './identity-bytes.mjs';

export { digest, json };
export const semanticsIdentity = document => document ? { version: document.version, digest: digest(json(document)) } : undefined;

// Compatibility depends only on declared versions, never on wording or its digest.
export function compareSemantics(saved, document) {
  const previous = saved ?? 0;
  const { version, compatibleWith, incompatibleWith } = document ?? {};
  if (!Number.isSafeInteger(previous) || previous < 0 || !Number.isSafeInteger(version) || version <= 0
      || !Array.isArray(compatibleWith) || compatibleWith.length > 256
      || !Array.isArray(incompatibleWith) || incompatibleWith.length > 256) return 'UNKNOWN';
  const declared = new Set();
  let status = 'UNKNOWN';
  for (const [versions, result] of [[compatibleWith, 'COMPATIBLE'], [incompatibleWith, 'INCOMPATIBLE']]) {
    for (let index = 0; index < versions.length; index++) {
      const value = Object.hasOwn(versions, index) ? versions[index] : undefined;
      if (!Number.isSafeInteger(value) || value < 0 || value >= version || declared.has(value)) return 'UNKNOWN';
      declared.add(value);
      if (value === previous) status = result;
    }
  }
  return previous === version ? 'SAME' : status;
}

// The pinned runtime ships the compiler-compatible codec beside its entry point.
const require = createRequire(import.meta.url);
const codec = require(fileURLToPath(new URL('./canonical.js', import.meta.resolve('@keir/runtime-node'))));
export function canonicalSourceDigest(source) {
  return digest(codec.canonicalBytes(codec.parseModelJson(Buffer.from(source))));
}

export function bindForAdmission(dcmBytes, model) {
  const implementations = Object.fromEntries(Object.entries(model.capabilities).map(([id, cap]) => [id, {
    version: cap.version, mode: 'simulation', keyType: model.hostKey.type,
    invoke: async () => { throw new Error('Admission cannot dispatch'); },
  }]));
  const binding = bindModel(dcmBytes, implementations);
  if (!binding.boundModel || binding.diagnostic) throw new Error('Invalid host model');
  return binding.boundModel;
}

export function readFixedModel(bytes) {
  if (!(bytes instanceof Uint8Array) || !bytes.length || bytes.length > 65536) throw new Error('Invalid model bytes');
  const model = codec.parseModelJson(Buffer.from(bytes));
  if (!['keir-dcm/4', 'keir-dcm/5', 'keir-dcm/6'].includes(model?.format)) throw new Error('Unsupported model format');
  const dcmBytes = codec.canonicalBytes(model);
  bindForAdmission(dcmBytes, model);
  return { model, dcmBytes };
}

export function admissionModel(artifactBytes, host, resolveTrustedDefinition) {
  const trusted = resolveTrustedDefinition(host.pins);
  if (!trusted || host.definitionId !== trusted.definitionId || digest(host.dcmBytes) !== trusted.pins.modelRef.digest
      || !Buffer.from(host.dcmBytes).equals(Buffer.from(trusted.dcmBytes))) throw new Error('Host definition mismatch');
  const artifact = JSON.parse(Buffer.from(artifactBytes).toString('utf8'));
  if (artifact.entrypoint !== trusted.pins.hook) throw new Error('Artifact trigger mismatch');
  if (artifact.compiler !== trusted.pins.compiler) throw new Error('Artifact compiler mismatch');
  return { artifact, boundModel: bindForAdmission(trusted.dcmBytes, JSON.parse(trusted.dcmBytes)) };
}
