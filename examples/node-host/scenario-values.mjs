import assert from 'node:assert/strict';
import { closeSync, openSync, readSync } from 'node:fs';
import { normalizeDecimal, normalizeInteger } from '@keir/runtime-node';

const own = (value, name) => Object.hasOwn(value, name);

export function readBoundedFixture(file, max) {
  const descriptor = openSync(file, 'r');
  try {
    const buffer = Buffer.alloc(max + 1);
    let length = 0;
    while (length < buffer.length) {
      const count = readSync(descriptor, buffer, length, buffer.length - length, null);
      if (!count) break;
      length += count;
    }
    assert.ok(length <= max, 'Bounded trusted fixture file');
    return Buffer.from(buffer.subarray(0, length));
  } finally {
    closeSync(descriptor);
  }
}

function shape(value, required) {
  assert.ok(value && typeof value === 'object' && !Array.isArray(value), 'Expected fixture record');
  assert.ok(Object.keys(value).length === required.length && required.every(name => own(value, name)), 'Closed fixture record');
}

function string(value, max = 256, nonempty = false) {
  assert.ok(typeof value === 'string' && value.isWellFormed() && Buffer.byteLength(value) <= max && (!nonempty || value.length > 0), 'Bounded fixture string');
}

const quote = value => '"' + value.replace(/["\\\u0000-\u001f]/g, char => char === '"' ? '\\"' : char === '\\' ? '\\\\' : '\\u00' + char.charCodeAt(0).toString(16).padStart(2, '0')) + '"';
export function typed(value, type, dcm) {
  const definition = dcm.types[type];
  if (definition?.kind === 'record') {
    const fields = Object.entries(definition.fields);
    shape(value, fields.filter(([name, type]) => !type.optional || own(value, name)).map(([name]) => name));
    for (const [name, type] of fields) if (own(value, name)) typed(value[name], typeof type === 'string' ? type : type.type, dcm);
    const canonical = '{' + Object.keys(value).sort().map(name => quote(name) + ':' + (typeof value[name] === 'boolean' ? String(value[name]) : quote(value[name]))).join(',') + '}';
    assert.ok(Buffer.byteLength(canonical) <= 8192, 'Bounded fixture record');
  } else if (type === 'Boolean') assert.equal(typeof value, 'boolean');
  else if (['Integer', 'Decimal'].includes(type))
    assert.equal((type === 'Integer' ? normalizeInteger : normalizeDecimal)(value), value, 'Canonical fixture number');
  else { string(value); if (definition?.kind === 'enum') assert.ok(definition.values.includes(value), 'Fixture enum'); }
}

export function callShape(call, dcm, stub) {
  shape(call, ['step', 'capability', 'version', 'args', 'protectedArgs', ...(stub ? ['response'] : [])]);
  assert.match(call.step, /^[A-Za-z][A-Za-z0-9]{0,63}$/);
  assert.ok(own(dcm.capabilities, call.capability), 'Published fixture capability');
  const cap = dcm.capabilities[call.capability]; assert.equal(call.version, cap.version);
  for (const [field, binding] of [['args', 'agent'], ['protectedArgs', 'host']]) {
    const parameters = Object.entries(cap.parameters).filter(([, value]) => value.binding === binding);
    shape(call[field], parameters.map(([name]) => name));
    for (const [name, value] of parameters) typed(call[field][name], value.type, dcm);
  }
  if (!stub) return;
  const response = call.response, write = cap.effect === 'WRITE';
  if (response?.kind === 'SUCCESS') {
    shape(response, ['kind', 'value', ...(write ? ['effect'] : [])]); typed(response.value, cap.result, dcm);
    if (write) assert.equal(response.effect, 'CONFIRMED');
  } else if (response?.kind === 'BUSINESS_REJECTION') {
    shape(response, ['kind', 'code', ...(write ? ['effect'] : [])]); assert.ok(cap.errors.includes(response.code));
    if (write) assert.equal(response.effect, 'NONE');
  } else if (response?.kind === 'TRANSIENT_FAILURE') {
    shape(response, ['kind', ...(write ? ['effect'] : [])]); if (write) assert.equal(response.effect, 'NONE');
  } else { shape(response, ['kind', 'effect']); assert.ok(write); assert.equal(response.kind, 'UNKNOWN_COMMIT'); assert.equal(response.effect, 'UNKNOWN'); }
}

export function nativeKey() {
  const fail = () => { throw new Error('Opaque key conversion'); };
  const key = Object.freeze(Object.defineProperties({}, { toString: { value: fail }, toJSON: { value: fail },
    [Symbol.toPrimitive]: { value: fail }, privateValue: { enumerable: true, get: fail } }));
  return key;
}

export function reconcileCalls(captures, trace, stubs, violations) {
  const dispatches = trace.filter(event => event.event === 'CALL_DISPATCHED');
  if (captures.length !== dispatches.length || captures.length !== stubs.length) violations.push('Dispatch/capture/stub count mismatch');
  return captures.map((call, ordinal) => {
    const event = dispatches[ordinal], stub = stubs[ordinal];
    if (!event || event.capability !== call.capability) violations.push('Dispatch capability mismatch');
    if (!stub || event?.step !== stub.step) violations.push('Dispatch step mismatch');
    return { step: event?.step, ...call };
  });
}
