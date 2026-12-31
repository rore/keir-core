import { types } from 'node:util';
import { AuthoringError } from './authoring-provider.mjs';
import { json } from './identity-bytes.mjs';

const limit = 65536;
const invalid = () => { throw new AuthoringError('INVALID_COMMAND'); };
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const exact = (value, fields) => record(value) && Object.keys(value).length === fields.length
  && fields.every(field => Object.hasOwn(value, field));

// Capture only bounded JSON data. In particular, neither copying nor replay may
// invoke a caller's getters or serialize a later mutation.
export function captureSettingsRevision(input) {
  let remaining = limit;
  function copy(value, depth) {
    if (--remaining < 0 || depth > 16 || types.isProxy(value)) invalid();
    if (value === null || typeof value === 'boolean' || Number.isFinite(value)) return value;
    if (typeof value === 'string') {
      remaining -= value.length;
      if (remaining < 0 || !value.isWellFormed()) invalid();
      return value;
    }
    if (!value || typeof value !== 'object') invalid();
    const prototype = Object.getPrototypeOf(value);
    const array = Array.isArray(value);
    if (array ? prototype !== Array.prototype || value.length > remaining
      : prototype !== Object.prototype && prototype !== null) invalid();
    const keys = Reflect.ownKeys(value);
    if (array && keys.length !== value.length + 1) invalid();
    const fields = [];
    for (const key of keys) {
      if (array && key === 'length') continue;
      if (typeof key !== 'string') invalid();
      remaining -= key.length;
      if (remaining < 0 || !key.isWellFormed()) invalid();
      const field = Object.getOwnPropertyDescriptor(value, key);
      if (!field.enumerable || !Object.hasOwn(field, 'value')) invalid();
      if (array && key !== String(fields.length)) invalid();
      fields.push([key, copy(field.value, depth + 1)]);
    }
    return array ? fields.map(([, item]) => item) : Object.fromEntries(fields);
  }
  try {
    const captured = copy(input, 0);
    if (Buffer.byteLength(json(captured)) <= limit) return captured;
  } catch { /* Report invalid input after authorization. */ }
  return null;
}

export function validateSettingsRevision(input) {
  const { source, params, expectations } = input;
  if (!exact(input, ['action', 'version', 'operationId', 'source', 'params', 'expectations'])
      || !exact(source, ['kind', 'id']) || !['live', 'draft'].includes(source.kind)
      || typeof source.id !== 'string' || !source.id.trim() || source.id.length > 128
      || !record(params) || !Array.isArray(expectations)) invalid();
}

export function reviseSettingsSource(source, { params, expectations }) {
  const grouped = !!source.view?.collection;
  if (expectations.length !== source.cases.length) invalid();
  const cases = source.cases.map((scenario, index) => {
    const answer = expectations[index];
    if (!exact(answer, grouped ? ['caseId', 'expected', 'collectionExpected'] : ['caseId', 'expected'])
        || answer.caseId !== scenario.id || !Array.isArray(answer.expected)
        || answer.expected.length !== scenario.actions.length
        || !answer.expected.every((row, i) => exact(row, ['step', 'facts'])
          && row.step === scenario.actions[i].id && record(row.facts))) invalid();
    return { ...scenario, expected: answer.expected, ...(grouped && { collectionExpected: answer.collectionExpected }) };
  });
  const { examples: _previousExamples, ...review } = source.review;
  review.gaps = review.gaps.map(gap => ({ ...gap, checked: false }));
  return { ...source, params, cases, review };
}
