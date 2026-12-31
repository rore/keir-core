import { MAX_OUTPUT_TOKENS } from './authoring-config.mjs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { AuthoringError, abortable, providerDispatchFailure, PROVIDER_REPLY_CODES } from './authoring-provider.mjs';

export function retainsOffer(result) {
  return !result?.proposal;
}

export function offerContext(facts, optional, omitted = false) {
  const fields = Object.entries(optional).filter(([, value]) => value !== undefined);
  if (!fields.length) return facts;
  const complete = { ...facts, ...Object.fromEntries(fields) };
  return !omitted && Buffer.byteLength(JSON.stringify(complete)) <= 98304
    ? complete : { ...facts, ...Object.fromEntries(fields.map(([key]) => [`${key}Omitted`, true])) };
}

const fail = code => { throw new AuthoringError(code); };
const integer = value => Number.isSafeInteger(value) && value >= 0;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const token = value => typeof value === 'string' && value === value.trim() && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const digest = value => typeof value === 'string' && value.length === 71 && /^sha256:[0-9a-f]{64}$/.test(value);
const size = value => Buffer.byteLength(JSON.stringify(value));
const active = new Set();
const correctionUnavailable = new Set(['DISPATCH_DENIED', 'AI_BUSY', 'PROVIDER_UNAVAILABLE', 'PROVIDER_TIMEOUT',
  'PROVIDER_RATE_LIMIT', 'PROVIDER_REDIRECT', 'CREDENTIALS_INVALID', ...PROVIDER_REPLY_CODES]);
const rejectionMessages = Object.freeze({
  EXAMPLES_FAILED: 'The isolated examples ran, but at least one result differed from what was expected. No draft was saved. Check which result you want before trying again.',
  EXAMPLES_UNAVAILABLE: 'The isolated examples could not verify the result. No draft was saved. Ask what the app can check.',
  EXAMPLES_INCOMPLETE: 'The examples did not show every required part of the rule. No draft was saved. Ask which case would demonstrate the missing behavior.',
  LINK_UNAVAILABLE: 'The required relationship between the steps was not verified. No draft was saved. Ask which relationship the app declares and what an example can check.',
  CAPABILITY_UNAVAILABLE: 'A step requires an operation outside this discussion’s available catalog. No draft was saved. Ask which operations are available.',
  REVIEW_UNAVAILABLE: 'The rule could not be described from the app’s declarations. No draft was saved. Ask what the available declarations cover.',
  REPAIR_CHANGED_CANDIDATE: 'The correction did not make only the permitted change. No draft was saved. Send a new request to try again.',
  DATAFLOW_UNAVAILABLE: 'An expression referred to a value that was unavailable there. No draft was saved. Ask which values are available.',
  TYPE_MISMATCH: 'A value did not match the type required by the app. No draft was saved. Ask which values the app accepts.',
});
const rejectedMessage = 'The request could not be prepared using the tools and declarations available for this turn. No draft was saved. Ask what is available or send a new request.';
const string = Object.freeze({ type: 'string' });
const tool = (name, description, properties) => Object.freeze({ name, description,
  parameters: Object.freeze({ type: 'object', properties: Object.freeze(properties), required: Object.freeze(Object.keys(properties)), additionalProperties: false }) });
export const clarificationTool = tool('ask_clarification', 'After checking feasibility, ask one question about an unresolved business choice that changes the outcome and has no declared default. Then pause. Before asking about a rejected operation or failed check, read the applicable event failure policy. If the host already decides the outcome, preserve it and prepare the supported request. An optional error handler is not a choice the person needs to make. A failed read is not a successful negative result.', { question: string });

// Take ownership of the command's records before calling host code. Leave
// validation to the entry point so authorization still takes precedence.
export function captureAuthoringInput(input) {
  function copy(record, nested, next) {
    if (!object(record)) return record;
    const fields = Object.getOwnPropertyDescriptors(record);
    if (Reflect.ownKeys(fields).some(key => !Object.hasOwn(fields[key], 'value'))) fail('INVALID_COMMAND');
    if (nested && Object.hasOwn(fields, nested)) fields[nested].value = copy(fields[nested].value, next);
    return Object.defineProperties({}, fields);
  }
  try { return copy(input, 'edit', 'wording'); }
  catch { return null; }
}

export function normalizeSendOptions({ explainOnly, edit }) {
  if (!(explainOnly === undefined || typeof explainOnly === 'boolean')) fail('INVALID_COMMAND');
  if (edit === undefined) return explainOnly ? { explainOnly } : {};
  if (explainOnly || !object(edit) || !['live', 'draft', 'proposal'].includes(edit.kind)
      || typeof edit.id !== 'string' || !edit.id.isWellFormed() || !edit.id.trim() || edit.id.length > 128
      || Object.keys(edit).some(key => !['kind', 'id', 'replaceOfferId', 'wording'].includes(key))
      || Object.hasOwn(edit, 'replaceOfferId') && (edit.kind === 'proposal' || typeof edit.replaceOfferId !== 'string'
        || !edit.replaceOfferId.isWellFormed() || !edit.replaceOfferId.trim() || edit.replaceOfferId.length > 128)) fail('INVALID_COMMAND');
  const wording = Object.hasOwn(edit, 'wording') && edit.wording;
  const fields = ['hook', 'returnField', 'expectedField'];
  if (Object.hasOwn(edit, 'wording') && (!object(wording) || Object.keys(wording).length !== fields.length
      || !fields.every(key => Object.hasOwn(wording, key) && typeof wording[key] === 'string'
        && /^[A-Za-z][A-Za-z0-9_]{0,127}(?![\s\S])/.test(wording[key])))) fail('INVALID_COMMAND');
  return { edit: { kind: edit.kind, id: edit.id,
    ...(Object.hasOwn(edit, 'replaceOfferId') && { replaceOfferId: edit.replaceOfferId }),
    ...(wording && { wording: Object.fromEntries(fields.map(key => [key, wording[key]])) }) } };
}

function wordingGuard({ hook, returnField, expectedField }, { editSource, entries, isolation }) {
  const { programs, cases, agreement, view, params } = structuredClone(editSource);
  const matches = programs.flatMap((program, index) => program.entrypoint === hook ? [index] : []);
  const [index] = matches;
  const reject = () => fail('STALE_CONTEXT');
  if (matches.length !== 1 || !entries?.some(entry => entry.model?.digest === programs[index].model
      && Object.hasOwn(entry.entrypoints ?? {}, hook)) || !Array.isArray(isolation?.operations)) reject();
  const record = JSON.parse(programs[index].source).return?.record;
  const binding = Object.hasOwn(record ?? {}, returnField) && record[returnField];
  if (!object(binding) || Object.keys(binding).length !== 1 || !Object.hasOwn(binding, 'literal')
      || typeof binding.literal !== 'string') reject();
  const operations = new Map(isolation.operations.map(operation => [operation.id, operation]));
  if (operations.size !== isolation.operations.length) reject();
  const selected = [];
  for (const [i, scenario] of cases.entries()) {
    for (const [j, action] of scenario.actions.entries()) {
      const operation = operations.get(action.operation);
      if (!Array.isArray(operation?.entrypoints)) reject();
      if (!operation.entrypoints.includes(hook)) continue;
      const row = scenario.expected?.[j];
      const fields = operation.observation?.properties;
      if (operation.entrypoints.length !== 1 || operation.nestedInvocation
          || !Object.hasOwn(fields ?? {}, expectedField) || fields[expectedField]?.type !== 'string'
          || row?.step !== action.id || !Object.hasOwn(row.facts ?? {}, expectedField)
          || row.facts[expectedField] !== binding.literal) reject();
      selected.push([i, j]);
    }
  }
  if (!selected.length) reject();
  const authored = source => ({ programs: source.programs.map(item => ({ ...item, source: JSON.parse(item.source) })),
    cases: source.cases, agreement: source.agreement, view: source.view ?? null });
  const original = authored({ programs, cases, agreement, view });
  return {
    check(source, resolved, provisional = false) {
      const deny = () => fail('INVALID_TOOL_ARGUMENTS');
      if (!isDeepStrictEqual(resolved ?? null, params)) deny();
      const next = authored(source);
      const record = next.programs[index]?.source.return?.record;
      const value = record?.[returnField];
      if (!object(value) || Object.keys(value).length !== 1) deny();
      const [i, j] = selected[0];
      const text = next.cases[i]?.expected?.[j]?.facts?.[expectedField];
      if (typeof text !== 'string' || !text.isWellFormed() || text === binding.literal) deny();
      let constant = value.literal;
      if (typeof value.cel === 'string') {
        try { constant = JSON.parse(value.cel); } catch { /* The compiler may diagnose this expression. */ }
      }
      if (constant !== text && !(provisional && typeof value.cel === 'string' && constant === undefined)) deny();
      const expected = structuredClone(original);
      expected.programs[index].source.return.record[returnField] = value;
      for (const [i, j] of selected) expected.cases[i].expected[j].facts[expectedField] = text;
      if (!isDeepStrictEqual(next, expected)) deny();
    },
    canRepair: slot => slot?.index === index && slot.field === 'cel'
      && isDeepStrictEqual(slot.path, ['return', 'record', returnField]),
  };
}

export function checkEditOffer(edit, pendingOfferId) {
  if (edit && (edit.kind === 'proposal' ? !pendingOfferId || edit.id !== pendingOfferId
    : edit.replaceOfferId !== pendingOfferId)) fail('STALE_CONTEXT');
}

export function describedCatalog(published, { entries, semantics, undescribed }) {
  const status = published.status === 'COMPLETE' && (undescribed.events.length || undescribed.operations.length)
    ? 'PARTIAL' : published.status;
  return { ...published, entries, semantics, status };
}

export function createAuthoringState({ ownerId, sessionId, conversationId, runId }, now = Date.now()) {
  if (![ownerId, sessionId, conversationId, runId].every(token) || !integer(now)) fail('CONTEXT_INVALID');
  return { ownerId, sessionId, conversationId, runId, version: 0, createdAt: now, activeMs: 0, status: 'IDLE',
    counts: { calls: 0, tools: 0, compiles: 0, simulations: 0, clarifications: 0, inputs: 0 },
    usage: { inputTokens: 0, outputTokens: 0 },
    inputIds: [], callIds: [], continuation: undefined, pending: undefined, handles: undefined,
    dispatchOrdinal: 0, inFlight: null, checkpoint: null, lastResult: null, evidenceHandle: null };
}

function handles(value) {
  if (!object(value) || !integer(value.draftVersion) || !(value.revisionId === null || token(value.revisionId))
      || !(value.suiteDigest === null || digest(value.suiteDigest))) fail('HOST_RESULT_INVALID');
  return { revisionId: value.revisionId, draftVersion: value.draftVersion, suiteDigest: value.suiteDigest };
}
const same = (left, right) => left.revisionId === right.revisionId && left.draftVersion === right.draftVersion && left.suiteDigest === right.suiteDigest;
function argumentsFor(call, tools) {
  const schema = tools.find(item => item.name === call.name)?.parameters;
  if (!schema) fail('INVALID_TOOL_ARGUMENTS');
  if (!object(call.arguments) || Object.keys(call.arguments).length !== schema.required.length
      || !schema.required.every(key => {
        const field = schema.properties[key], value = call.arguments[key];
        return Object.hasOwn(call.arguments, key) && (field.type === 'integer' ? integer(value)
          : field.type === 'string' ? typeof value === 'string'
            && (!field.enum || field.enum.includes(value)) : true); // Structured host arguments are validated by that host.
      })) fail('INVALID_TOOL_ARGUMENTS');
  return call.arguments;
}
function boundedText(value, max) {
  if (typeof value !== 'string' || !value.isWellFormed() || !value.trim() || Buffer.byteLength(value) > max) fail('INVALID_TOOL_ARGUMENTS');
  return value;
}
function diagnostics(value) {
  if (!Array.isArray(value) || !value.length || value.length > 16) fail('HOST_RESULT_INVALID');
  return value.map(item => {
    if (!object(item) || typeof item.code !== 'string' || !/^[A-Z][A-Z0-9_]{0,63}$/.test(item.code)
        || typeof item.path !== 'string' || item.path.length > 512) fail('HOST_RESULT_INVALID');
    const identifier = /^[A-Za-z][A-Za-z0-9_]{0,63}$/;
    const slot = item.code === 'NOMINAL_MISMATCH' && typeof item.parameter === 'string' && identifier.test(item.parameter)
      && typeof item.expectedType === 'string' && identifier.test(item.expectedType);
    return { code: item.code, path: item.path, ...(slot && { parameter: item.parameter, expectedType: item.expectedType }) };
  });
}

// Await durable checkpoints and verify live ownership before dispatch.
export async function runAuthoringTurn({ provider, host, context, state, input, transcript, signal,
   instructions, tools, hostTools = {}, discoverBeforeReply = false, pendingOfferId,
   maxProviderCalls = Infinity, maxRepairs = 1, requireDiagnosedRepair = false }) {
  input = captureAuthoringInput(input);
  if (!instructions) return { status: 'BLOCKED', code: 'AUTHORING_GUIDE_UNAVAILABLE' };
  if (!object(context) || !object(state) || !integer(state.version) || !object(state.counts) || !object(state.usage)
      || !['inputTokens', 'outputTokens'].every(key => integer(state.usage[key]))
      || !integer(state.dispatchOrdinal) || !Array.isArray(state.inputIds) || !Array.isArray(state.callIds)) return { status: 'BLOCKED', code: 'CONTEXT_INVALID' };
  const scope = JSON.stringify([state?.ownerId, state?.conversationId]);
  if (active.has(scope)) return { status: 'BLOCKED', code: 'AI_BUSY' };
  if (state.status === 'RUNNING') return { status: 'BLOCKED', code: 'RUN_INTERRUPTED' };
  const start = performance.now();
  const elapsed = () => Math.max(0, Math.ceil(performance.now() - start));
  let admitted = false, registered = false, journalOpen = false, checkpointFailed = false, recordedMs = 0;
  let renewals = 0, lastRenewal = '', lastTool = null, renewedRepair = false;
  let repairOffer = null, repairs = 0, dispatchedRequest, branchRepair;
  let settledRejection;
  const settledFacts = new Map();
  const identity = Object.fromEntries(['ownerId', 'sessionId', 'conversationId', 'runId'].map(key => [key, state[key]]));
  const ownState = () => Object.entries(identity).every(([key, value]) => state[key] === value);
  const recordTime = () => {
    const total = elapsed(); state.activeMs += total - recordedMs; recordedMs = total;
  };
  const checkpoint = record => {
    recordTime();
    state.checkpoint = record;
    const validate = result => {
      if (result === false && !(record.phase === 'DISPATCH' && record.kind === 'provider')) fail('TOOL_FAILED');
      return result;
    };
    try {
      const result = context.checkpoint(state);
      if (result !== null && result !== undefined && typeof result.then === 'function') {
        return Promise.resolve(result).then(validate).catch(error => {
          checkpointFailed = true;
          if (error instanceof AuthoringError) throw error;
          throw new AuthoringError('TOOL_FAILED');
        });
      }
      return validate(result);
    } catch (error) {
      checkpointFailed = true;
      if (error instanceof AuthoringError) throw error;
      throw new AuthoringError('TOOL_FAILED');
    }
  };
  const dispatch = async (kind, callId) => {
    if (!integer(state.dispatchOrdinal + 1)) fail('BUDGET_EXHAUSTED');
    const previous = state.checkpoint;
    state.inFlight = { ordinal: ++state.dispatchOrdinal, kind, ...(callId && { callId }) };
    if (await checkpoint({ phase: 'DISPATCH', ...state.inFlight }) === false) {
      state.inFlight = null;
      state.checkpoint = previous;
      fail('DISPATCH_DENIED');
    }
    journalOpen = true;
  };
  const resultCheckpoint = (outcome, details) => {
    const dispatched = state.inFlight;
    state.inFlight = null;
    try {
      const saved = checkpoint({ phase: 'RESULT', ...dispatched, outcome, ...details });
      if (saved?.then) return saved.then(() => { journalOpen = false; }, error => { state.inFlight = dispatched; throw error; });
    }
    catch (error) { state.inFlight = dispatched; throw error; }
    journalOpen = false;
  };
  const terminal = async event => {
    if (!admitted) return event;
    if (!ownState()) return { status: 'BLOCKED', code: 'STALE_CONTEXT' };
    if (!['BLOCKED', 'CANCELLED'].includes(event.status)) await checkNow();
    if (settledRejection && !journalOpen && !checkpointFailed && event.status === 'BLOCKED'
        && ['SHARED_OFFER_INVALID', 'INVALID_TOOL_ARGUMENTS'].includes(event.code)) {
      const preparationCode = Object.hasOwn(rejectionMessages, settledRejection) ? settledRejection : undefined;
      event = { ...event, message: preparationCode ? rejectionMessages[preparationCode] : rejectedMessage,
        rejection: { runId: identity.runId, version: state.version, requestId: input.id, code: event.code,
          ...(preparationCode && { preparationCode }) } };
    }
    state.continuation = undefined; state.pending = undefined;
    state.status = event.status; state.lastResult = event;
    try { await checkpoint({ phase: 'TERMINAL' }); return event; }
    catch (error) {
      const code = signal?.aborted ? 'CANCELLED' : error.code;
      const failure = { status: code === 'CANCELLED' ? 'CANCELLED' : 'BLOCKED', code };
      state.status = failure.status; state.lastResult = failure;
      return failure;
    }
  };
  const check = () => {
    if (signal?.aborted || state.status === 'CANCELLED') fail('CANCELLED');
    if (!ownState() || !['ownerId', 'sessionId', 'conversationId', 'runId'].every(key => token(state[key]) && context[key] === state[key])
        || typeof context.current !== 'function') fail('STALE_CONTEXT');
    const validate = value => {
      if (signal?.aborted || state.status === 'CANCELLED') fail('CANCELLED');
      if (!ownState() || !['ownerId', 'sessionId', 'conversationId', 'runId'].every(key => token(state[key]) && context[key] === state[key])) {
        fail('STALE_CONTEXT');
      }
      if (value !== true) fail('STALE_CONTEXT');
      if (!integer(state.createdAt) || !integer(state.activeMs)) fail('CONTEXT_INVALID');
    };
    const current = context.current();
    if (current !== null && current !== undefined && typeof current.then === 'function') return Promise.resolve(current).then(validate, () => fail('STALE_CONTEXT'));
    validate(current);
  };
  const checkNow = async () => { const pending = check(); if (pending) await pending; };
  const consume = key => {
    if (!integer(state.counts[key]) || !integer(state.counts[key] + 1)) fail('HOST_RESULT_INVALID');
    state.counts[key]++;
  };
  const combined = signal ?? new AbortController().signal;
  const wait = async work => {
    await checkNow();
    let result;
    try { result = await abortable(Promise.resolve().then(async () => { await checkNow(); return work(); }), combined); }
    catch (error) { if (combined.aborted) fail('CANCELLED'); throw error; }
    await checkNow(); return result;
  };
  const currentDraft = async () => {
    const actual = handles(await wait(() => host.readDraft()));
    if (state.handles && !same(actual, state.handles)) fail('STALE_DRAFT');
    state.handles = actual;
  };
  try {
    const initialCheck = check();
    if (initialCheck) await initialCheck;
    if (!object(host) || !['discover', 'readDraft'].every(key => typeof host[key] === 'function')
        || !object(provider) || typeof provider.complete !== 'function' || 'maxMicros' in provider || 'reserveMicros' in provider
        || 'budget' in context || typeof context.checkpoint !== 'function') fail('CONFIG_INVALID');
    if (!object(input) || !token(input.id) || input.expectedVersion !== state.version) fail('STALE_CONVERSATION');
    const mode = normalizeSendOptions(input);
    checkEditOffer(mode.edit, pendingOfferId);
    state.continuation = undefined; state.pending = undefined; delete state.contextFull;
    boundedText(input.text, 8192);
    if (state.inputIds.includes(input.id)) fail('DUPLICATE_INPUT');
    if (active.has(scope)) fail('AI_BUSY');
    consume('inputs'); state.inputIds.push(input.id); state.version++;
    state.status = 'RUNNING'; active.add(scope); registered = true;
    await checkpoint({ phase: 'ADMIT' });
    admitted = true;
    await currentDraft();
    let editIdentity, authorityIdentity;
    const discover = async () => {
      const facts = await wait(() => host.discover());
      await currentDraft();
      if (!object(facts) || size(facts) > 131072) fail('CONTEXT_LIMIT');
      if (facts.currentDraft && !same(handles(facts.currentDraft), state.handles)) fail('STALE_DRAFT');
      const isolation = facts.isolation && {
        initial: facts.isolation.initial, operations: facts.isolation.operations, collection: facts.isolation.collection,
      };
      const authority = JSON.stringify([facts.status, facts.snapshot, facts.base, facts.entries, facts.semantics, isolation]);
      if (authorityIdentity !== undefined && authorityIdentity !== authority) fail('STALE_CONTEXT');
      authorityIdentity = authority;
      if (mode.edit) {
        const source = facts.editSource;
        if (!object(source) || source.kind !== mode.edit.kind || source.id !== mode.edit.id
            || !Array.isArray(source.programs) || !source.programs.length || !Array.isArray(source.cases) || !source.cases.length
            || !(source.view === null || object(source.view)) || !(source.params === null || object(source.params))) fail('STALE_CONTEXT');
        const exact = createHash('sha256').update(JSON.stringify(source)).digest('hex');
        if (editIdentity !== undefined && editIdentity !== exact) fail('STALE_CONTEXT');
        editIdentity = exact;
      }
      return facts;
    };
    const preparation = tools.some(tool => tool.name === 'prepare_candidate');
    let facts = discoverBeforeReply || preparation || mode.edit ? await discover() : null;
    const reachable = facts?.isolation?.operations && new Set(facts.isolation.operations.flatMap(operation => operation.entrypoints));
     const wording = mode.edit?.wording && wordingGuard(mode.edit.wording, facts);
     const allowed = tools.filter(tool => tool.name !== 'prepare_candidate'
       ? !wording || tool.name === 'ask_clarification'
       : !mode.explainOnly && (!pendingOfferId || mode.edit)
         && facts?.entries?.some(entry => Object.keys(entry.entrypoints ?? {}).some(hook => !reachable || reachable.has(hook))));
     if (wording && (typeof hostTools.prepare_candidate?.run !== 'function'
         || !allowed.some(tool => tool.name === 'prepare_candidate' && tool.parameters.properties.change))) fail('STALE_CONTEXT');
    if (preparation) {
      maxProviderCalls = Math.min(maxProviderCalls, 2);
      maxRepairs = Math.min(maxRepairs, 1);
      requireDiagnosedRepair = true;
    }
    const normalMessage = async renewedContext => {
       const currentFacts = renewedContext ? null : facts;
       const history = typeof transcript === 'function' ? transcript(currentFacts ?? renewedContext?.currentContext) : transcript;
       return history?.messages.length || history?.truncated || renewedContext || currentFacts
         ? JSON.stringify({ ...(history && { transcript: history }),
          ...(currentFacts && { currentContext: currentFacts }), currentUserMessage: input.text,
          ...(renewedContext && { renewedContext }) }) : input.text;
    };
    const renew = async request => {
      if (journalOpen || checkpointFailed || state.inFlight || state.checkpoint?.phase !== 'RESULT'
          || !['SUCCESS', 'REJECTED'].includes(state.checkpoint.outcome) || renewals >= 4) fail('CONTEXT_LIMIT');
      await checkNow(); await currentDraft();
      const currentContext = await discover();
      const originalArguments = lastTool?.outcome === 'REJECTED' && lastTool.name === repairOffer?.name
        && lastTool.result?.remainingAttempts === 1 ? repairOffer.originalArguments : undefined;
       const renewedContext = { currentContext,
         lastTool: originalArguments ? { ...lastTool, arguments: originalArguments } : lastTool,
         settledFacts: [...settledFacts.values()].filter(value => value !== lastTool) };
      const fingerprint = createHash('sha256').update(JSON.stringify(renewedContext)).digest('hex');
      if (fingerprint === lastRenewal) fail('CONTEXT_LIMIT');
      const fresh = { ...request, input: await normalMessage(renewedContext), continuation: undefined, toolResult: undefined };
      if (typeof provider.preflight === 'function') provider.preflight(fresh);
      else if (size({ input: fresh.input, tools: fresh.tools, instructions: fresh.instructions }) > 131072) fail('CONTEXT_LIMIT');
      await checkNow();
      // Drop the entire native chain, including its opaque reasoning and call/result pairs, together.
      // Renewal does not dispatch a tool. The rejected arguments are private to this repair request.
      state.continuation = undefined; state.pending = undefined; delete state.contextFull;
      renewals++; lastRenewal = fingerprint; renewedRepair = originalArguments !== undefined;
      return fresh;
    };
    let message = await normalMessage();
      let turnInstructions = `${instructions}\n\nDescribe what happens in everyday terms and explain any limits without tool labels. Treat fixed host behavior as a fact, not a choice. When the declarations and request settle the behavior, prepare the rule and state any material interpretation or limit in the agreement. Ask only if an unresolved business choice changes the result. Explain unsupported requirements; never silently weaken them.`;
     if (allowed.some(tool => tool.name === 'prepare_candidate')) {
       turnInstructions += '\n\nUse the host’s normal failure behavior for ordinary calls: leave the onError array empty even if errors are declared. Preserve existing failure behavior on edits unless the person asks to change it. Add a handler only when the requested behavior needs a specific rejection result and the host can demonstrate it in an example. If a required result cannot be checked, explain the limit and wait for agreement before proposing different behavior.';
      }
      if (mode.edit && facts?.editSource) {
        if (allowed.some(tool => tool.name === 'prepare_candidate' && tool.parameters.properties.change))
          turnInstructions += '\n\nAnswer questions directly. Clarify an ambiguous change before preparing a replacement. Only prepare an explicit change to the displayed version: use change.kind and change.id matching editSource, an exact quote from the current request, and a separate description of the change. Keep existing example inputs and unrelated expectations. Set changeDefaults only for an explicit request to change the declared defaults. Write expectations from the request, before running the examples.';
       if (facts.editSource.params)
          turnInstructions += '\n\nFor this edit, the selected programs\' params.defaults are their declared defaults. editSource.params contains the resolved settings used to run the selected revision and check its examples. These can differ. Copy the declared defaults from each selected program unless the person explicitly asks to change the defaults. Never copy resolved settings into program defaults to make them match. For a wording-only edit change only the requested wording and the corresponding expected results. Describe the resolved settings separately from any default.';
      }
     if (wording) turnInstructions += `\n\nThis Send permits only the specified wording edit: ${JSON.stringify(mode.edit.wording)}. Use a string literal for the selected return, update only its matching expected facts to the same text, and keep everything else unchanged. Set changeDefaults to false.`;
     const callsBeforeSend = state.counts.calls;
    for (;;) {
      await checkNow();
      if (state.counts.calls - callsBeforeSend >= maxProviderCalls) fail('BUDGET_EXHAUSTED');
      const permitted = repairOffer ? allowed.filter(item => item.name === repairOffer.name) : allowed;
      let request = { input: message, continuation: state.continuation, toolResult: state.pending,
         tools: permitted,
         instructions: turnInstructions, signal: combined };
      if (state.contextFull) request = await renew(request);
      else if (typeof provider.preflight === 'function') {
        try { provider.preflight(request); }
        catch (error) {
          if (!(error instanceof AuthoringError) || error.code !== 'CONTEXT_LIMIT') throw error;
          // Optional host context must never block a request that fits without it.
          if (host.omitOptionalContext?.() && !request.continuation && !request.toolResult) {
            facts = await discover();
            request = { ...request, input: message = await normalMessage() };
            provider.preflight(request);
          } else request = await renew(request);
        }
       } else if (size({ input: request.input, tools: request.tools, instructions: request.instructions }) > 131072) fail('CONTEXT_LIMIT');
       await checkNow(); consume('calls');
       dispatchedRequest = request;
       await dispatch('provider');
       let branchHintIncluded;
       const response = await wait(() => {
         if (branchRepair) {
           const result = request.toolResult ? JSON.parse(request.toolResult.output)
             : JSON.parse(request.input).renewedContext?.lastTool.result;
           if (result?.remainingAttempts === 1 && result.next === branchRepair.next)
             branchHintIncluded = branchRepair.ordinal;
         }
         return provider.complete(request);
       });
      if (!object(response) || !Array.isArray(response.calls) || response.calls.length > 1 || typeof response.text !== 'string'
          || size(response) > 262144 || !object(response.usage) || !integer(response.usage.inputTokens) || !integer(response.usage.outputTokens)
          || response.usage.inputTokens > 135168 || response.usage.outputTokens > MAX_OUTPUT_TOKENS) fail('PROVIDER_RESPONSE_INVALID');
      await currentDraft();
       const { inputTokens, outputTokens } = response.usage;
       if (!integer(state.usage.inputTokens + inputTokens) || !integer(state.usage.outputTokens + outputTokens)) fail('TOKEN_LIMIT');
       state.usage.inputTokens += inputTokens; state.usage.outputTokens += outputTokens;
       // The adapter echoes the private repair input in its chain. This last call needs no continuation.
       state.continuation = renewedRepair ? undefined : response.continuation;
       state.pending = undefined; message = undefined;
        await resultCheckpoint('SUCCESS', { usage: { inputTokens, outputTokens },
          ...(branchHintIncluded !== undefined && { branchHintIncluded }) });
       branchRepair = undefined;
      if (repairOffer && !response.calls.length) {
        const { code, diagnostics, fallback } = repairOffer;
        await checkNow();
        const explanation = response.text.trim();
        const outcome = fallback ?? { status: 'BLOCKED', code, ...(diagnostics && { diagnostics }) };
        return await terminal(explanation && explanation.isWellFormed() && Buffer.byteLength(explanation) <= 2048
          ? { ...outcome, correctionExplanation: explanation } : outcome);
      }
       if (!response.calls.length) return await terminal({ status: 'IDLE', message: response.text });
       const call = response.calls[0];
       await checkNow();
        if (!token(call?.id) || state.callIds.includes(call.id)) fail('PROVIDER_RESPONSE_INVALID');
       if (!permitted.some(tool => tool.name === call.name)) {
         settledRejection = 'INVALID_TOOL_ARGUMENTS';
         return await terminal({ status: 'BLOCKED', code: 'INVALID_TOOL_ARGUMENTS' });
       }
       consume('tools');
       state.callIds.push(call.id);
       if (call.name === 'ask_clarification') consume('clarifications');
      await dispatch('tool', call.id);
        let output, event, rejection, originalArguments, outcome = 'SUCCESS';
      try {
        await checkNow();
         const args = argumentsFor(call, permitted);
         const hostTool = Object.hasOwn(hostTools, call.name) ? hostTools[call.name] : null;
        if (call.name === 'ask_clarification') {
          const question = boundedText(args.question, 2048);
          state.pending = { id: call.id, output: JSON.stringify({ status: 'AWAITING_USER' }) };
          event = { status: 'AWAITING_USER', message: question };
          } else if (hostTool) {
            if (call.name === 'prepare_candidate' && !repairOffer) originalArguments = structuredClone(args);
            if (wording && args.change?.changeDefaults !== false) fail('INVALID_TOOL_ARGUMENTS');
            let wordingChecked = false;
            const result = await wait(() => hostTool.run(host, args, { draft: { ...state.handles }, signal: combined,
              ...(wording && { wording: { ...wording, check(source, params, provisional) {
                wording.check(source, params, provisional);
                if (!provisional) wordingChecked = true;
              } } }),
            }));
            await currentDraft();
            const proposal = result.event?.terminal?.proposal;
            if (wording && proposal) {
              if (!wordingChecked || proposal.base !== facts.base) fail('INVALID_TOOL_ARGUMENTS');
              wording.check(proposal.source, proposal.source.params);
            }
           output = result.output;
          if (result.event) {
            if (size(result.event) > 131072) fail('BYTE_LIMIT');
            state.pending = { id: call.id, output: JSON.stringify(result.event.result) };
             event = result.event.terminal;
          }
        } else fail('INVALID_TOOL_ARGUMENTS');
        if (!event) {
          if (size(output) > 131072) fail('BYTE_LIMIT');
          state.pending = { id: call.id, output: JSON.stringify({ ok: true, result: output }) };
        } else if (size(event) > 131072) fail('BYTE_LIMIT');
      } catch (error) {
        if (!(error instanceof AuthoringError) || error.code !== 'INVALID_TOOL_ARGUMENTS') throw error;
        const offer = Object.hasOwn(hostTools, call.name) ? hostTools[call.name] : null;
        const offerCode = offer?.invalidOfferCode;
         const next = typeof error.repairHint === 'string' && error.repairHint.isWellFormed()
           && Buffer.byteLength(error.repairHint) <= 4096 && error.repairHint;
          const remaining = offerCode && repairs < maxRepairs && !error.stopRepair && (!requireDiagnosedRepair || next)
            && (!mode.edit?.wording || error.wordingRepair === true) ? 1 : 0;
          const issues = offerCode && diagnostics(error.diagnostics ?? [{ code: 'INVALID_TOOL_ARGUMENTS', path: '/arguments' }]);
          if (offerCode) {
           const facts = error.preparationRejection;
           if (facts || call.name === 'prepare_candidate') {
             const { expandedBranchHint, ...summary } = facts ?? { code: 'INVALID_TOOL_ARGUMENTS' };
             const branchHintOffered = remaining === 1 && !!next && expandedBranchHint === true;
             rejection = { ...summary, branchHintOffered };
             if (branchHintOffered) branchRepair = { ordinal: state.inFlight.ordinal, next };
           }
          const retained = offer.retainOfferDiagnostic ? { diagnostics: issues } : {};
          // A usable proposal stays available when the attempt to improve it comes to nothing, unless the tool withdraws it.
           const fallback = !mode.edit?.wording && (error.fallback ?? repairOffer?.fallback);
          repairOffer = { name: call.name, code: offerCode, ...retained, ...(fallback && { fallback }),
            ...(remaining && next && originalArguments && { originalArguments }) };
          if (remaining) repairs++;
          else event = fallback || { status: 'BLOCKED', code: offerCode, ...retained };
         } else if (requireDiagnosedRepair) event = { status: 'BLOCKED', code: 'INVALID_TOOL_ARGUMENTS' };
        state.pending = { id: call.id, output: JSON.stringify({ ok: false, code: error.code,
           ...(offerCode && { saved: false, diagnostics: issues,
              remainingAttempts: remaining, ...(remaining && { next: next || 'Correct only the reported format or field, keep the same agreed behavior, and call this tool once more.' }) }) }) };
        outcome = 'REJECTED';
      }
      const settled = { name: call.name, ...(outcome === 'SUCCESS' && { arguments: call.arguments }), outcome,
        result: state.pending ? JSON.parse(state.pending.output) : event };
      if (size({ continuation: state.continuation, pending: state.pending }) > 262144) {
        state.continuation = undefined; state.pending = undefined; state.contextFull = true;
      }
       await resultCheckpoint(outcome, rejection && { preparationRejection: rejection });
      if (outcome === 'REJECTED') settledRejection = rejection?.code ?? 'INVALID_TOOL_ARGUMENTS';
      const key = JSON.stringify(settled);
      lastTool = settledFacts.get(key) ?? settled;
      if (!event) settledFacts.set(key, lastTool);
      if (event) return await terminal(event);
    }
  } catch (error) {
    const code = error instanceof AuthoringError ? error.code : 'TOOL_FAILED';
    const status = code === 'CANCELLED' ? 'CANCELLED' : 'BLOCKED';
    const retained = code === 'PROVIDER_REPLY_BODY_INTERRUPTED' && state.inFlight?.kind === 'provider'
      ? repairOffer?.diagnostics : undefined;
    if (journalOpen && !checkpointFailed && ownState()) {
       const providerFailure = state.inFlight?.kind === 'provider' ? providerDispatchFailure(error, dispatchedRequest) : undefined;
      try {
        const current = context.current();
         if (await current === true) {
           const outcome = providerFailure?.kind === 'LOCAL_BUSY' ? 'REJECTED' : 'UNKNOWN';
           await resultCheckpoint(outcome, providerFailure && { providerFailure });
         }
       } catch { /* The host finalizer retains an unresolved dispatch. */ }
     }
    if (repairOffer?.fallback && correctionUnavailable.has(code) && !journalOpen && !checkpointFailed) {
      try {
        await currentDraft();
        return await terminal(repairOffer.fallback);
      } catch (error) {
        const stale = error instanceof AuthoringError ? error.code : 'TOOL_FAILED';
        return await terminal({ status: stale === 'CANCELLED' ? 'CANCELLED' : 'BLOCKED', code: stale });
      }
    }
    return await terminal({ status, code, ...(retained && { diagnostics: retained }) });
  } finally {
    if (admitted && ownState()) {
      recordTime();
      state.continuation = undefined; state.pending = undefined;
    }
    if (registered) active.delete(scope);
  }
}
