import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { createInterface } from 'node:readline/promises';
import { createAuthoring, sqliteStore } from '@keir/authoring';
import { readAuthoringConfig } from '@keir/authoring/authoring-config';
import { createAuthoringProvider } from '@keir/authoring/authoring-provider';
import { host, mayBook } from './host.mjs';
import { savedReply } from './saved-reply.mjs';

const config = readAuthoringConfig();
if (config.status !== 'ready' && config.code !== 'AI_NOT_CONFIGURED') throw new Error(config.code);
const live = config.status === 'ready';
const request = live && process.argv.slice(2).join(' ')
  || 'Refuse a booking with guests if the room does not allow guests. Say: Choose a room that allows guests.';

// Use a file instead of ':memory:' to keep the conversation and the rule.
const studio = createAuthoring({ host, provider: live ? createAuthoringProvider(config) : savedReply, store: sqliteStore(new DatabaseSync(':memory:')) });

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

console.log(`You: ${request}\n${live ? `Asking ${config.model}. This can take a minute.` : 'No AI provider is set, so a saved reply is used.'}`);
await act('send', request);
console.log(`Assistant: ${state.messages.at(-1).text}`);
if (!state.proposal) process.exit(); // The assistant asked a question or explained a limit.

// Keir writes this description from the rule itself, not from what the assistant said about it.
const plain = condition => typeof condition === 'string' ? condition
  : condition.all ? condition.all.map(plain).join(' and ') : condition.any ? condition.any.map(plain).join(' or ') : JSON.stringify(condition);
const { review, cases } = state.proposal.source;
for (const { event, refuses, ifFails } of review.rules) {
  if (refuses) console.log(`\n${event}, refuse when ${plain(refuses.when)}`);
  console.log(`If the rule fails: ${ifFails}`);
}
for (const { id, initial, actions, expected } of cases) {
  console.log(`Example ${id}: ${JSON.stringify({ ...initial, ...actions[0].args })} -> ${JSON.stringify(expected[0].facts)}`);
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
const rooms = { library: { allowsGuests: false, seats: '6' }, hall: { allowsGuests: true, seats: '40' } };
const selected = await studio.selected();
for (const roomId of Object.keys(rooms)) {
  const { allowed, message } = await mayBook(selected, { roomId, guests: '2' }, { user: 'sam', getRoom: id => rooms[id] });
  console.log(`Sam books the ${roomId} with 2 guests: ${allowed ? 'saved' : `refused. ${message}`}`);
}
