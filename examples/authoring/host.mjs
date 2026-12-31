import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { digest, json } from '@keir/authoring/identity';
import { bindModel, invokeProgram } from '@keir/runtime-node';
import { prepareMiniApp } from '@keir/runtime-node/mini-app';

const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const model = read('./model.json'), semantics = read('./semantics.json');
const HOOK = 'BeforeBooking';

// The model's identity is the hash of its canonical JSON.
const dcmBytes = Buffer.from(json(model));
const modelRef = { digest: digest(dcmBytes), domainId: model.domain.id, domainVersion: model.domain.version };

// Runs the rule for one booking. Checks and real use differ only in `mode` and `getRoom`.
async function runRule({ manifestBytes, artifacts }, { mode, getRoom, booking, user, signal, modelBytes = dcmBytes }) {
  const { boundModel, diagnostic } = bindModel(modelBytes, {
    'rooms.get': { version: '1', mode, keyType: model.hostKey.type, invoke: ({ roomId }, { actorId }) => {
      const room = getRoom(roomId, actorId);
      return room ? { kind: 'SUCCESS', value: room } : { kind: 'BUSINESS_REJECTION', code: 'ROOM_NOT_FOUND' };
    } },
  });
  if (diagnostic) throw new Error(diagnostic.code);
  const { bundleDigest, hooks } = prepareMiniApp(manifestBytes, artifacts, { [HOOK]: boundModel });
  const clock = { nowMs: () => Math.floor(performance.now()) };
  const outcome = await invokeProgram(hooks[HOOK], booking, {
    bindings: { actorId: user }, requestKey: randomUUID(), event: { id: randomUUID(), source: 'bookings' },
    deadline: { clock, expiresAtMs: clock.nowMs() + 1000 },
  });
  signal?.throwIfAborted();
  // Only a completed ALLOW without effects lets the booking continue.
  const completed = outcome.classification === 'COMPLETED' && outcome.effects.length === 0;
  const allowed = completed && outcome.result.decision === 'ALLOW';
  return { bundleDigest, allowed, message: allowed ? '' : completed ? outcome.result.message : 'The rule could not be checked.' };
}

// Real use: call this before you save. `selected` comes from `studio.selected()`.
export async function mayBook(selected, booking, { user, getRoom, modelBytes }) {
  if (selected === null) return { allowed: true, message: '' }; // No rule is turned on.
  return runRule(selected, { mode: 'real', getRoom, booking, user, modelBytes });
}

const record = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const count = { type: 'string', pattern: '^(0|[1-9][0-9]{0,2})$', description: 'A whole number as text, such as "2".' };

export const host = {
  id: 'example.bookings',

  // What a rule may use, and what it means.
  discover: () => ({ snapshot: 'v1', status: 'COMPLETE', entries: [{ model: modelRef, format: model.format, domain: model.domain,
    types: model.types, entrypoints: model.entrypoints, capabilities: model.capabilities }] }),
  semantics: () => semantics,
  resolveDefinition: () => ({ definitionId: 'bookings', dcmBytes,
    pins: { definitionId: 'bookings', hook: HOOK, compiler: 'keir-compiler-java/0.9.0', modelDigest: modelRef.digest, modelRef } }),

  // What an example can set up, do and observe.
  isolation: () => ({
    initial: record({ allowsGuests: { type: 'boolean' }, seats: count }),
    operations: [{ id: 'bookings.save', description: 'Try to save a booking for the room.', entrypoints: [HOOK],
      input: record({ guests: count }), observation: record({ saved: { type: 'boolean' }, message: { type: 'string' } }) }],
  }),

  // Runs one example on made-up data and reports what happened. It never sees the expected result.
  async observeCase({ actor, initial, actions, caseDigest, manifestBytes, artifacts, signal }, modelBytes) {
    const rows = [], invocations = [];
    let bundleDigest;
    for (const { id, args } of actions) {
      const result = await runRule({ manifestBytes, artifacts }, { mode: 'simulation', getRoom: () => initial,
        booking: { roomId: 'example-room', guests: args.guests }, user: actor, signal, modelBytes });
      bundleDigest = result.bundleDigest;
      rows.push({ step: id, state: 'KNOWN', facts: { saved: result.allowed, message: result.message } });
      invocations.push({ step: id, entrypoint: HOOK });
    }
    return { caseDigest, bundleDigest, rows, invocations };
  },
};
