import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createInterface } from 'node:readline/promises';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { readAuthoringConfig } from '@keir/authoring/authoring-config';
import { createAuthoringProvider } from '@keir/authoring/authoring-provider';
import { host, mayBook } from './host.mjs';
import { savedReply } from './saved-reply.mjs';

// Without a request, everything stays offline. With one, a real AI provider is called, and it may charge you.
const asked = process.argv.slice(2).join(' ');
const config = asked ? readAuthoringConfig() : null;
if (asked && config.status !== 'ready') {
  console.error(`Your own request needs an AI provider: ${config.code}. The variables are listed in authoring-sdk/README.md.`);
  process.exit(1);
}
const request = asked || 'Refuse a booking with guests if the room does not allow guests. Say: Choose a room that allows guests.';

// Use a file instead of ':memory:' to keep the conversation and the rule.
const studio = createAuthoring({ host, provider: asked ? createAuthoringProvider(config) : savedReply, store: sqliteStore(new DatabaseSync(':memory:')) });

// Your server sets the person and the session. authorize() throws if they may no longer change rules.
const session = { actor: 'admin', sessionId: 'example', authorize() {} };
let state = await studio.read(session);
const act = async (action, text) => {
  try {
    state = await studio.command(session, { action, text, version: state.version, operationId: randomUUID() });
  } catch (error) {
    console.error(`${action} failed: ${error.code ?? error.message}. The codes are explained in authoring-sdk/README.md.`);
    process.exit(1);
  }
};

console.log(`You: ${request}\n${asked ? `Asking ${config.model}. This can take a minute.` : 'Using a saved reply instead of an AI provider.'}`);
await act('send', request);
console.log(`Assistant: ${state.messages.at(-1).text}`);
if (!state.proposal) process.exit(); // The assistant asked a question or explained a limit.

// Keir writes this description from the rule itself, not from what the assistant said about it.
const nested = condition => typeof condition === 'string' ? condition : `(${plain(condition)})`;
const plain = condition => typeof condition === 'string' ? condition
  : (condition.all ?? condition.any).map(nested).join(condition.all ? ' and ' : ' or ');
const { review, cases } = state.proposal.source;
for (const { event, refuses, handled, ifFails, notes } of review.rules) {
  console.log(`\n${event}, refuse when: ${plain(refuses.when)}`);
  for (const { label, value } of refuses.shows) console.log(`  ${label}: ${value}`);
  for (const { does, code } of handled) console.log(`  If "${does}" answers ${code}, the rule stops: ${ifFails}`);
  console.log(`  If the rule fails: ${ifFails}`);
  for (const note of notes) console.log(`  Note: ${note}`);
}
for (const { id, initial, actions, expected } of cases) {
  console.log(`Example ${id}, starting with ${JSON.stringify(initial)}`);
  for (const { id: step, args } of actions) {
    console.log(`  ${step} ${JSON.stringify(args)} -> ${JSON.stringify(expected.find(item => item.step === step).facts)}`);
  }
}
for (const { rule, what } of review.gaps) console.log(`Not shown by the examples: ${rule}: ${what}`);

const terminal = createInterface({ input: process.stdin, output: process.stdout });
const answers = terminal[Symbol.asyncIterator]();
const yes = async question => {
  process.stdout.write(`\n${question} (y/n) `);
  return /^y/i.test((await answers.next()).value ?? '');
};
try {
  if (!await yes('Save this rule and check its examples?')) process.exit();
  await act('confirm');
  console.log(`Examples passed: ${state.draft.evidence.passed}`);
  if (!state.draft.evidence.passed || !await yes('Approve this exact version?')) process.exit();
  await act('approve');
  if (!await yes('Turn it on?')) process.exit();
  await act('activate');
} finally { terminal.close(); }

// From here on there are no AI requests. This is what your booking service does before it saves.
const selected = await studio.selected();
await act('check');
assert.equal(state.draft.approved, false);
assert.deepEqual(await studio.selected(), selected);
const rooms = { library: { allowsGuests: false, seats: '8' }, hall: { allowsGuests: true, seats: '8' } };
for (const roomId of Object.keys(rooms)) {
  const { allowed, message } = await mayBook(selected, { roomId, guests: '2' }, { user: 'sam', getRoom: id => rooms[id] });
  console.log(`Sam books the ${roomId} with 2 guests: ${allowed ? 'saved' : `refused. ${message}`}`);
}
