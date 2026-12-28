import { randomUUID } from 'node:crypto';
import { digest, json, semanticsIdentity } from './identity.mjs';
import { createCompiler } from './compiler.mjs';
import { clarificationTool, createAuthoringState, describedCatalog, offerContext, retainsOffer, runAuthoringTurn } from './keir-authoring-agent.mjs';
import { AuthoringError } from './authoring-provider.mjs';
import { authoringTranscript } from './authoring-transcript.mjs';
import { miniAppAuthoringHandler, readAuthoringCatalog, resolvePublishedDefinition } from './mini-app-authoring.mjs';
import { validateScopedOperations } from './mini-app-preparation.mjs';
import { CURRENT_EVALUATION_PACKET_PIN, SETTINGS_PACKET_PIN, declaresEvaluation, declaresSettings, isCurrentPreparation,
  loadPreparationPacket, readPackagedPreparationPacket, supportsEvaluation, supportsSettings } from './preparation-packet.mjs';
import { checkReceipt, observe, readBundle, savedReceipt, validInvocations, verifyProposal } from './verification.mjs';

export { sqliteStore } from './sqlite.mjs';

async function packagedPacket(options) {
  const packet = await loadPreparationPacket(await readPackagedPreparationPacket(options) ?? {}, options);
  if (!packet) throw new AuthoringError('AUTHORING_GUIDE_UNAVAILABLE');
  return packet;
}

const requireState = ok => { if (!ok) throw new AuthoringError('STALE_CONTEXT'); };
const identity = value => digest(json(value));
const initial = () => ({ version: 0, messages: [], active: null, selection: 'UNINITIALIZED' });
const summary = revision => ({ revisionId: revision.revisionId, source: revision.source,
  bundleDigest: revision.bundleDigest, evidence: revision.evidence, approved: !!revision.approval });
const approvalDigest = revision => identity({ evidence: revision.evidence, source: revision.source,
  ...(revision.execution && { snapshot: revision.snapshot, execution: revision.execution }) });

// One store represents one host-selected policy scope. The host authenticates
// each request and atomically appends only if the previous version still matches.
export function createAuthoring({ host, store, provider, beforeDispatch, packet, compiler = createCompiler() }) {
  if (provider && (Object.hasOwn(provider, 'maxMicros') || Object.hasOwn(provider, 'reserveMicros')))
    throw new AuthoringError('CONFIG_INVALID');
  // The catalog is static for this store. Live session checks surround every command and dispatch.
  const scope = { target: host.id, authorize() { requireState(host.id === scope.target); } };
  const catalog = () => JSON.parse(readAuthoringCatalog(host, scope));
  async function guideFor(entries, current = false) {
    const settings = entries.some(declaresSettings), evaluation = entries.some(declaresEvaluation);
    const guide = packet ?? await packagedPacket({ settings, evaluation, current });
    if ((current && !isCurrentPreparation(guide)) || (evaluation && !supportsEvaluation(guide)) || (settings && !supportsSettings(guide)))
      throw new AuthoringError('AUTHORING_GUIDE_UNAVAILABLE');
    return guide;
  }
  const inputs = () => ({ host: scope.target, catalog: catalog(), isolation: host.isolation(), semantics: host.semantics() });
  const fingerprint = () => identity(inputs());
  const executionDigest = context => identity({ host: context.host, catalog: context.catalog, isolation: context.isolation });
  const resolveWith = context => (model, hook) => resolvePublishedDefinition(host, scope, context.catalog.entries, model, hook);
  function admitted(revision, context = inputs(), exact = true) {
    requireState(revision?.hostId === host.id && (!exact || revision.snapshot === identity(context))
      && revision.isolationDigest === identity(context.isolation)
      && revision.sourceDigest === identity(revision.source)
      && revision.source.cases.length > 0);
    const bundle = readBundle({ ...revision.source, artifacts: revision.artifacts }, resolveWith(context));
    requireState(bundle.bundleDigest === revision.bundleDigest);
    return bundle;
  }
  function approved(revision, context = inputs(), exact = true) {
    const { revisionId, evidence, approval, bundleDigest } = revision;
    requireState(revisionId && evidence?.passed === true && evidence.eligible === true && evidence.revisionId === revisionId
      && evidence.id === evidence.evidenceId && evidence.sourceDigest === revision.sourceDigest
      && evidence.cases.length === revision.source.cases.length
      && evidence.cases.every((item, i) => item.caseDigest === identity(revision.source.cases[i]) && item.outcome.status === 'PASS')
      && evidence.bundleDigest === bundleDigest && approval?.evidenceId === evidence.id
      && approval.revisionId === revisionId && approval.digest === approvalDigest(revision));
    const bundle = admitted(revision, context, exact);
    if (bundle.configDigest !== undefined) {
      requireState(evidence.configDigest === bundle.configDigest);
      requireState(evidence.cases.every(({ invocations }, index) =>
        validInvocations(bundle, revision.source.cases[index].actions, invocations, context.isolation)));
      requireState(Object.keys(bundle.bindings).every(hook =>
        evidence.cases.some(({ invocations }) => invocations.some(({ entrypoint }) => entrypoint === hook))));
    }
    return bundle;
  }
  async function selection(state) {
    if (!state || state.selection === 'UNINITIALIZED' && state.active === null) return { status: 'NOT_SET_UP' };
    if (state.selection === null && state.active === null) return { status: 'OFF' };
    try {
      const revision = state.active;
      requireState(revision && state.selection === revision.revisionId);
      const context = inputs();
      if (revision.execution) {
        const guide = await guideFor(context.catalog.entries);
        const described = guide.readHostSemantics(context.semantics, context.catalog.entries);
        const previous = revision.execution.semantics;
        requireState(!described.problem && described.semantics && Number.isSafeInteger(previous?.version)
          && /^sha256:[a-f0-9]{64}$/.test(previous.digest)
          && revision.execution.digest === executionDigest(context)
          && ['SAME', 'COMPATIBLE'].includes(guide.compareSemantics(previous.version, described.semantics)));
        requireState(identity(context) === fingerprint());
      }
      const bundle = approved(revision, context, !revision.execution);
      return { status: 'LIVE', revision, bundle };
    } catch {
      return { status: 'BLOCKED', reason: 'The selected rule could not be verified. Review a replacement or disable it.' };
    }
  }
  const decisionBaseline = state => identity({ selection: state.selection, active: state.active, draft: state.draft });
  function pendingOffer(state, { actor, sessionId }, context) {
    const proposal = state.proposal;
    if (!proposal?.authority || proposal.authority.actor !== actor || proposal.authority.sessionId !== sessionId
        || proposal.authority.baseline !== decisionBaseline(state)) return;
    if (proposal.source?.preparation !== undefined
        && ![CURRENT_EVALUATION_PACKET_PIN, SETTINGS_PACKET_PIN].includes(proposal.source.preparation)) return;
    try {
      admitted(proposal, context ?? inputs());
      return proposal;
    } catch { /* A stale or corrupt offer has no confirmation authority. */ }
  }
  async function view(state, session) {
    const { version, messages, draft } = state;
    const selected = await selection(state);
    const proposal = pendingOffer(state, session);
    let draftCurrent = false;
    try {
      if (draft) { admitted(draft); draftCurrent = true; }
    } catch { /* Keep the draft readable without new decision authority. */ }
    await session.authorize();
    return { version, messages, proposal: proposal && { id: proposal.base, source: proposal.source },
      draft: draft && { ...summary(draft), current: draftCurrent },
      active: selected.revision ? summary(selected.revision) : null,
      selection: { status: selected.status, ...(selected.reason && { reason: selected.reason }),
        ...(selected.revision && { revisionId: selected.revision.revisionId }) } };
  }
  async function send(state, input, session, write, current) {
    const { actor, sessionId, signal } = session;
    const context = inputs();
    const { catalog: published, isolation, semantics } = context;
    // Choose the fresh checker only after projecting the authorized hooks.
    const semanticsReader = await guideFor(published.entries);
    const snapshot = identity(context), resolveDefinition = resolveWith(context);
    let prior;
    try { if (state.draft) { admitted(state.draft, context); prior = state.draft.source; } } catch { /* Historical draft source is not provider context. */ }
    const described = semanticsReader.readHostSemantics(semantics, published.entries);
    if (described.problem) throw new AuthoringError('HOST_RESULT_INVALID');
    const offeredModels = new Set(described.entries.map(entry => entry.model.digest));
    const guide = await guideFor(published.entries.filter(entry => offeredModels.has(entry.model.digest)), true);
    let unsavedProposal;
    const pending = pendingOffer(state, session, context);
    if (pending) {
      try {
        const { agreement, cases, programs, view } = pending.source;
        validateScopedOperations(cases, isolation, described.entries);
        unsavedProposal = { agreement, cases, programs, ...(view && { view }) };
      } catch { /* Stale or invalid unsaved material is not provider context. */ }
    }
    const base = identity({ actor, sessionId, version: state.version, snapshot });
    const check = candidate => {
      if (signal?.aborted) throw new AuthoringError('CANCELLED');
      requireState(snapshot === fingerprint() && (!candidate || candidate.base === base && candidate.snapshot === published.snapshot));
    };
    const handler = miniAppAuthoringHandler(guide, {
      compiler, check, hostId: host.id, target: scope.target, base, snapshot: () => snapshot, isolation,
      isolationDigest: identity(isolation), described: () => described, saved: () => prior?.cases ?? [], resolveDefinition,
      validatePlan(programs, cases, view) {
        validateScopedOperations(cases, isolation, published.entries);
        host.validatePlan?.({ programs, cases, ...(view && { view }) });
      },
      examine: (prepared, altered, { signal }) => verifyProposal(guide, prepared, altered, {
        hostId: host.id, compiler, resolveDefinition, isolation, check, signal,
        run: ({ programs, artifacts, scenario, preparation, params }) => observe(readBundle({ programs, artifacts, preparation, params }, resolveDefinition), scenario,
          { host, isolation, actor, target: host.id, signal }),
      }),
    });
    let withdrawOffer = false;
    const ids = { ownerId: actor, sessionId, conversationId: host.id.replaceAll('.', '_'), runId: input.operationId };
    const turn = createAuthoringState(ids);
    const draft = { revisionId: state.draft?.revisionId ?? null, draftVersion: state.version, suiteDigest: prior ? identity(prior.cases) : null };
    const selected = await selection(state);
    const live = selected.revision;
    const draftState = state.draft && { revisionId: state.draft.revisionId, current: !!prior,
      checked: !!state.draft.evidence, passed: state.draft.evidence?.passed, approved: !!state.draft.approval };
    const selectionFacts = { status: selected.status, ...(live && { revisionId: live.revisionId }) };
    const facts = { ...describedCatalog(published, described), base, isolation, prior,
      selection: selectionFacts, draft: draftState };
    const liveSource = live && live.sourceDigest !== state.draft?.sourceDigest ? live.source.review.rules : undefined;
    const optional = { unsavedProposal, liveRules: liveSource };
    const full = offerContext(facts, optional);
    let omitOptional = false;
    const result = await runAuthoringTurn({
      provider, state: turn, signal, instructions: guide.instructions, discoverBeforeReply: true,
      input: { id: input.operationId, expectedVersion: 0, text: input.text },
      transcript: authoringTranscript([...state.messages].reverse().map(message => ({ payload: json(message) }))),
      host: {
        readDraft: () => draft,
        discover: () => omitOptional ? offerContext(facts, optional, true) : full,
        omitOptionalContext() {
          if (omitOptional || (!full.unsavedProposal && !full.liveRules)) return false;
          return omitOptional = true;
        },
      },
      tools: [clarificationTool, guide.prepareCandidateTool(isolation, described.entries, { snapshot: published.snapshot, base })],
      hostTools: { prepare_candidate: { ...handler, async run(...args) {
        try { return await handler.run(...args); }
        catch (error) {
          if (!retainsOffer(error)) withdrawOffer = true;
          throw error;
        }
      } } }, maxProviderCalls: 2, requireDiagnosedRepair: true,
      context: { ...ids, current: async () => await current() && snapshot === fingerprint(),
        async checkpoint({ checkpoint }) {
          check();
          if (checkpoint.phase === 'ADMIT') {
            state.messages = [...state.messages.slice(-18), { role: 'user', text: input.text }];
          }
          if (withdrawOffer) delete state.proposal;
          if (checkpoint.phase === 'DISPATCH' && checkpoint.kind === 'provider' && beforeDispatch) {
            const allowed = await beforeDispatch({ actor, target: scope.target, operationId: input.operationId, ordinal: checkpoint.ordinal, signal });
            check();
            requireState(await current());
            if (allowed === false) return false;
          }
          if (checkpoint.phase !== 'TERMINAL') await write(checkpoint, check);
        },
      },
    });
    if (result.status === 'BLOCKED' || result.status === 'CANCELLED') throw Object.assign(new AuthoringError(result.code), { diagnostics: result.diagnostics });
    check();
    state.messages.push({ role: 'assistant', text: result.message });
    if (result.proposal) state.proposal = { ...result.proposal, sourceDigest: identity(result.proposal.source),
      authority: { actor, sessionId, baseline: decisionBaseline(state) } };
    await write('COMPLETE', check);
  }

  return {
    async read(session) {
      await session.authorize();
      const state = await store.read() ?? initial();
      await session.authorize();
      return view(state, session);
    },
    async selected() {
      const state = await store.read();
      const selected = await selection(state);
      if (selected.status === 'OFF') return null;
      requireState(selected.status === 'LIVE');
      const { bundle, revision } = selected;
      return { revisionId: revision.revisionId, evidenceId: revision.evidence.id, bundleDigest: bundle.bundleDigest,
        manifestBytes: bundle.manifestBytes, artifacts: Object.fromEntries(Object.entries(bundle.bindings).map(([k, v]) => [k, v.artifact])),
        ...(bundle.configDigest !== undefined && { params: bundle.params, configDigest: bundle.configDigest }),
        ...(revision.source.view && { view: structuredClone(revision.source.view) }) };
    },
    async command(session, input) {
      const { actor, sessionId, signal, authorize } = session;
      await authorize();
      const { action, operationId, version } = input;
      requireState([actor, sessionId, operationId].every(value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value))
        && Number.isSafeInteger(version) && version >= 0);
      const request = identity({ actor, sessionId, input });
      const receipt = await store.receipt(operationId);
      const state = await store.read() ?? initial();
      await authorize();
      if (receipt) {
        requireState(receipt.request === request);
        const phase = state.operationId === operationId && state.request === request ? state.phase : receipt.phase;
        const replay = phase === 'COMPLETE' ? { status: 'COMPLETE' }
          : phase?.status === 'SAVED_UNCHECKED' ? { status: 'SAVED_UNCHECKED', revisionId: phase.revisionId }
          : { status: 'INTERRUPTED' };
        return { ...await view(state, session), replay };
      }
      requireState(state.version === version);
      delete state.reservedMicros; // Older checkpoints stay readable; new snapshots carry no SDK allowance.
      async function current() {
        const latest = await store.read();
        await authorize();
        return !signal?.aborted && (latest?.version ?? 0) === state.version;
      }
      async function write(phase, checkSend) {
        signal?.throwIfAborted();
        await authorize();
        const next = { ...state, version: state.version + 1, operationId, request, phase };
        const verify = async () => {
          await authorize();
          signal?.throwIfAborted();
          checkSend?.();
          if (action === 'confirm' || action === 'check') admitted(state.draft);
          if (action === 'approve' || action === 'activate') approved(state.draft);
        };
        requireState(await store.append(next, verify));
        state.version = next.version;
      }
      if (action === 'send') {
        await send(state, input, session, write, current);
        await authorize();
        return view(state, session);
      }
      else if (action === 'confirm' || action === 'check') {
        if (action === 'confirm') {
          const proposal = pendingOffer(state, session);
          requireState(proposal);
          const { authority: _authority, ...source } = proposal;
          state.draft = { ...source, revisionId: randomUUID(), draftVersion: state.version + 1 };
          delete state.proposal;
          const { revisionId, draftVersion } = state.draft;
          await write(savedReceipt({ revisionId, draftVersion }));
        }
        const revision = state.draft;
        requireState(revision);
        const context = inputs();
        const bundle = admitted(revision, context), cases = [];
        for (const scenario of revision.source.cases) {
          requireState(await current());
          cases.push(await observe(bundle, scenario, { host, isolation: context.isolation, actor, target: host.id, signal }));
        }
        admitted(revision);
        const outcomes = cases.map(item => item.outcome), passed = outcomes.every(result => result.status === 'PASS');
        const eligible = passed && Object.keys(bundle.bindings).every(hook =>
          cases.some(item => item.invocations.some(({ entrypoint }) => entrypoint === hook)));
        const proof = checkReceipt(revision.revisionId, revision.draftVersion, { passed, outcomes }, eligible);
        const evidence = { ...proof, id: proof.evidenceId, cases, bundleDigest: bundle.bundleDigest, sourceDigest: revision.sourceDigest,
          ...(bundle.configDigest !== undefined && { configDigest: bundle.configDigest }) };
        const { approval: _approval, execution: _execution, ...unchecked } = revision;
        state.draft = { ...unchecked, evidence };
      } else if (action === 'approve') {
        const draft = state.draft;
        requireState(draft?.evidence?.eligible && draft.evidence.passed);
        const context = inputs();
        admitted(draft, context);
        const execution = { digest: executionDigest(context), semantics: semanticsIdentity(context.semantics) };
        const guide = await guideFor(context.catalog.entries);
        const described = guide.readHostSemantics(context.semantics, context.catalog.entries);
        requireState(!described.problem && described.semantics && execution.semantics);
        const toApprove = { ...draft, execution };
        const approval = { actor, revisionId: draft.revisionId, evidenceId: draft.evidence.id, digest: approvalDigest(toApprove) };
        state.draft = { ...toApprove, approval };
        approved(state.draft);
      } else if (action === 'activate') {
        requireState(state.draft);
        approved(state.draft);
        state.active = structuredClone(state.draft);
        state.selection = state.draft.revisionId;
      } else if (action === 'disable') {
        state.active = null;
        state.selection = null;
      }
      else throw new AuthoringError('INVALID_COMMAND');
      if (state.proposal && state.proposal.authority?.baseline !== decisionBaseline(state))
        delete state.proposal;
      await write('COMPLETE');
      await authorize();
      return view(state, session);
    },
  };
}
