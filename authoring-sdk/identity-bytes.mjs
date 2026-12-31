import { createHash } from 'node:crypto';

export const digest = bytes => 'sha256:' + createHash('sha256').update(bytes).digest('hex');
const sorted = value => Array.isArray(value) ? value.map(sorted) : value && typeof value === 'object'
  ? Object.fromEntries(Object.keys(value).sort().map(key => [key, sorted(value[key])])) : value;
export const json = value => JSON.stringify(sorted(value));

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
