import { randomUUID } from 'node:crypto';
import { types } from 'node:util';
import { compareMiniApp } from '@keir/runtime-node/mini-app';
import { compareSemantics, digest, json, semanticsIdentity } from './identity.mjs';
import { createCompiler } from './compiler.mjs';
import { captureAuthoringInput, checkEditOffer, clarificationTool, createAuthoringState, describedCatalog, normalizeSendOptions, offerContext, runAuthoringTurn } from './keir-authoring-agent.mjs';
import { AuthoringError } from './authoring-provider.mjs';
import { authoringTranscript, withCorrectionExplanation } from './authoring-transcript.mjs';
import { displayedCandidateEdit, miniAppAuthoringHandler, readAuthoringCatalog, resolvePublishedDefinition } from './mini-app-authoring.mjs';
import { validateEvaluationCases, validateExpectedRows, validateScopedOperations } from './mini-app-preparation.mjs';
import { CURRENT_EVALUATION_PACKET_PIN, SETTINGS_PACKET_PIN, isCollectionPreparationPin, isSharedPreparationPin, declaresEvaluation, declaresReviewText, declaresSettings, isCurrentPreparation,
  isSettingsPreparationPin, loadPreparationPacket, readPackagedPreparationPacket, supportsEvaluation, supportsReviewText, supportsSettings } from './preparation-packet.mjs';
import { checkReceipt, linkWitness, observe, readBundle, savedReceipt, validInvocations, verifyProposal, witnessesLink } from './verification.mjs';
import { fixedHost } from './fixed-host.mjs';
import { checkCollectionRows } from './review-collection.mjs';
import { captureSettingsRevision, reviseSettingsSource, validateSettingsRevision } from './settings-revision.mjs';

export { sqliteStore } from './sqlite.mjs';

async function packagedPacket(options) {
  const packet = await loadPreparationPacket(await readPackagedPreparationPacket(options) ?? {}, options);
  if (!packet) throw new AuthoringError('AUTHORING_GUIDE_UNAVAILABLE');
  return packet;
}

const requireState = ok => { if (!ok) throw new AuthoringError('STALE_CONTEXT'); };
async function authorizeSession(session) {
  requireState(await session.authorize() !== false);
}
const identity = value => digest(json(value));
const initial = () => ({ version: 0, messages: [], active: null, selection: 'UNINITIALIZED' });
const messagesFor = (messages, { actor, sessionId }) => messages.flatMap(({ role, text, owner }) =>
  !owner || owner.actor === actor && owner.sessionId === sessionId ? [{ role, text }] : []);
const summary = revision => ({ revisionId: revision.revisionId, source: revision.source,
  bundleDigest: revision.bundleDigest, evidence: revision.evidence, approved: !!revision.approval });
const approvalDigest = revision => identity({ evidence: revision.evidence, source: revision.source,
  ...(revision.execution && { snapshot: revision.snapshot, execution: revision.execution }) });
// Older configured evidence remains readable. The edition-5 current checker
// has the same settings witnesses; the retired checker does not grant decisions.
const currentDecision = ({ source: { preparation } }) =>
  !isSettingsPreparationPin(preparation) || preparation === SETTINGS_PACKET_PIN;
const observedLinks = (source, cases, isolation) => (source.review.dependencies ?? []).every(({ links }) =>
  links.every(link => source.cases.some((item, index) =>
    item.id === link.example && cases[index]?.outcome.status === 'PASS'
      && witnessesLink(linkWitness(link, isolation), item, cases[index].invocations, isolation))));

// One store represents one host-selected policy scope. The host authenticates
// each request and atomically appends only if the previous version still matches.
export function createAuthoring({ host: suppliedHost, store, provider, beforeDispatch, packet, compiler = createCompiler() }) {
  if (provider && (Object.hasOwn(provider, 'maxMicros') || Object.hasOwn(provider, 'reserveMicros')))
    throw new AuthoringError('CONFIG_INVALID');
  const host = fixedHost(suppliedHost);
  // The catalog is static for this store. Live session checks surround every command and dispatch.
  const scope = { target: host.id, authorize() { requireState(host.id === scope.target); } };
  const catalog = () => JSON.parse(readAuthoringCatalog(host, scope));
  async function guideFor(entries, current = false, collection = false) {
    const settings = entries.some(declaresSettings), evaluation = entries.some(declaresEvaluation);
    const reviewText = entries.some(declaresReviewText);
    const guide = packet ?? await packagedPacket({ settings, evaluation, current, shared: current || reviewText,
      collection: reviewText ? 'v12' : current && settings && evaluation ? 'v11' : collection });
    if ((current && !isCurrentPreparation(guide)) || (evaluation && !supportsEvaluation(guide))
        || (settings && !supportsSettings(guide)) || (reviewText && !supportsReviewText(guide)))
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
    const bundle = readBundle({ ...revision.source, artifacts: revision.artifacts }, resolveWith(context), { isolation: context.isolation });
    requireState(bundle.bundleDigest === revision.bundleDigest);
    return bundle;
  }
  function approved(revision, context = inputs(), exact = true) {
    const { revisionId, evidence, approval, bundleDigest } = revision;
    requireState(revisionId && evidence?.passed === true && evidence.eligible === true && evidence.revisionId === revisionId
      && evidence.id === evidence.evidenceId && evidence.sourceDigest === revision.sourceDigest
      && evidence.cases.length === revision.source.cases.length
      && evidence.cases.every((item, i) => item.caseDigest === identity(revision.source.cases[i]) && item.outcome.status === 'PASS')
      && observedLinks(revision.source, evidence.cases, context.isolation)
      && evidence.bundleDigest === bundleDigest && approval?.evidenceId === evidence.id
      && approval.revisionId === revisionId && approval.digest === approvalDigest(revision));
    const bundle = admitted(revision, context, exact);
    if (revision.source.view?.collection) requireState(evidence.cases.every(({ caseDigest, rows, invocations }, index) => {
      const example = revision.source.cases[index];
      const identity = { bundleDigest, caseDigest };
      return invocations?.length === example.actions.length
        && validInvocations(bundle, example.actions, invocations, context.isolation)
        && compareMiniApp({ ...identity, rows: example.expected }, { ...identity, rows }).status === 'PASS'
        && checkCollectionRows(revision.source.view, context.isolation.collection, example, rows) === 'PASS';
    }));
    if (bundle.configDigest !== undefined || context.isolation.operations.some(({ nestedInvocation }) => nestedInvocation)) {
      if (bundle.configDigest !== undefined) requireState(evidence.configDigest === bundle.configDigest);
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
          && ['SAME', 'COMPATIBLE'].includes(compareSemantics(previous.version, described.semantics)));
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
        && !isSharedPreparationPin(proposal.source.preparation)
        && !isCollectionPreparationPin(proposal.source.preparation)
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
      if (draft && currentDecision(draft)) { admitted(draft); draftCurrent = true; }
    } catch { /* Keep the draft readable without new decision authority. */ }
    await authorizeSession(session);
    return { version, messages: messagesFor(messages, session), proposal: proposal && { id: proposal.base, source: proposal.source },
      draft: draft && { ...summary(draft), current: draftCurrent },
      active: selected.revision ? summary(selected.revision) : null,
      selection: { status: selected.status, ...(selected.reason && { reason: selected.reason }),
        ...(selected.revision && { revisionId: selected.revision.revisionId }) } };
  }
  async function send(state, input, session, write, current) {
    const { actor, sessionId, signal } = session;
    const owner = { actor, sessionId };
    const context = inputs();
    const { catalog: published, isolation, semantics } = context;
    // Choose the fresh checker only after projecting the authorized hooks.
    const semanticsReader = await guideFor(published.entries);
    const snapshot = identity(context), resolveDefinition = resolveWith(context);
    let prior;
    try { if (state.draft) { admitted(state.draft, context); prior = state.draft.source; } } catch { /* Historical draft source is not provider context. */ }
    let described = semanticsReader.readHostSemantics(semantics, published.entries);
    if (described.problem) throw host === suppliedHost ? new AuthoringError('HOST_RESULT_INVALID')
      : Object.assign(new AuthoringError('HOST_RESULT_INVALID'), { path: `/host/semantics${described.problem.path}` });
    const reachable = new Set(isolation.operations.flatMap(operation => operation.entrypoints));
    // Validate before projecting the events that can actually be exercised.
    if (Object.keys(semantics?.events ?? {}).some(hook => !reachable.has(hook))) {
      const events = Object.fromEntries(Object.entries(semantics.events).filter(([hook]) => reachable.has(hook)));
      described = semanticsReader.readHostSemantics({ ...semantics, events }, published.entries);
    }
    const offeredHooks = new Set(described.entries.flatMap(entry => Object.keys(entry.entrypoints)));
    const operations = isolation.operations.flatMap(({ nestedInvocation, ...operation }) => {
      const entrypoints = operation.entrypoints.filter(hook => offeredHooks.has(hook));
      const nested = nestedInvocation && entrypoints.includes(nestedInvocation.from) && entrypoints.includes(nestedInvocation.to);
      return entrypoints.length || (offeredHooks.size && !operation.entrypoints.length)
        ? [{ ...operation, entrypoints, ...(nested && { nestedInvocation }) }] : [];
    });
    const caseIsolation = { ...isolation, operations };
    const offeredModels = new Set(described.entries.map(entry => entry.model.digest));
    const guide = await guideFor(published.entries.filter(entry => offeredModels.has(entry.model.digest)), true,
      offeredHooks.has(caseIsolation.collection?.entrypoint));
    let unsavedProposal;
    const pending = pendingOffer(state, session, context);
    checkEditOffer(input.edit, pending?.base);
    const selected = await selection(state);
    const live = selected.revision;
    let editSource, editRevision;
    if (input.edit) {
      const { kind, id } = input.edit;
      editRevision = kind === 'proposal' ? pending : kind === 'live' ? live : state.draft;
      requireState(editRevision && (kind === 'proposal' ? editRevision.base : editRevision.revisionId) === id);
      if (kind === 'draft') admitted(editRevision, context);
      const { programs, agreement, cases, view, params } = editRevision.source;
      validateScopedOperations(cases, caseIsolation, described.entries);
      requireState(!guide.undescribedUse(programs, described.entries));
      editSource = { kind, id, programs, agreement, cases, view: view ?? null, params: params ?? null };
      if (Buffer.byteLength(json(editSource)) > 98304) throw new AuthoringError('CONTEXT_LIMIT');
    }
    if (pending) {
      try {
        const { agreement, cases, programs, view } = pending.source;
        validateScopedOperations(cases, caseIsolation, described.entries);
        unsavedProposal = { agreement, cases, programs, ...(view && { view }) };
      } catch { /* Stale or invalid unsaved material is not provider context. */ }
    }
    const baseline = decisionBaseline(state);
    const base = identity({ actor, sessionId, version: state.version, snapshot,
      ...(editRevision && { edit: input.edit, source: editRevision.sourceDigest }) });
    const check = candidate => {
      if (signal?.aborted) throw new AuthoringError('CANCELLED');
      requireState(snapshot === fingerprint() && baseline === decisionBaseline(state)
        && (!candidate || candidate.base === base && candidate.snapshot === published.snapshot));
    };
    const displayedEdit = editSource && displayedCandidateEdit(editSource, input.text, {
      checkedGap: editRevision.source.review.gaps?.some(gap => gap.checked),
    });
    const handler = miniAppAuthoringHandler(guide, {
      compiler, check, hostId: host.id, target: scope.target, base, snapshot: () => snapshot, isolation: caseIsolation,
      isolationDigest: identity(isolation), described: () => described, resolveDefinition,
      saved: () => editSource && editSource.kind !== 'proposal' ? editSource.cases : prior?.cases ?? [],
      comparison: () => editSource?.cases ?? prior?.cases ?? [],
      params: editSource?.params ?? undefined,
      validatePlan(programs, cases, view) {
        validateScopedOperations(cases, caseIsolation, published.entries);
        host.validatePlan?.({ programs, cases, ...(view && { view }) });
      },
      examine: (prepared, altered, { signal }) => verifyProposal(guide, prepared, altered, {
        hostId: host.id, compiler, resolveDefinition, isolation, check, signal,
         run: ({ programs, artifacts, scenario, preparation, params, view }) =>
           observe(readBundle({ programs, artifacts, preparation, params, view }, resolveDefinition, { isolation }), scenario,
             { host, isolation, actor, target: host.id, signal }),
      }),
    });
    const ids = { ownerId: actor, sessionId, conversationId: host.id.replaceAll('.', '_'), runId: input.operationId };
    const turn = createAuthoringState(ids);
    turn.version = state.version;
    const draft = { revisionId: state.draft?.revisionId ?? null, draftVersion: state.version, suiteDigest: prior ? identity(prior.cases) : null };
    const draftState = state.draft && { revisionId: state.draft.revisionId, current: !!prior && currentDecision(state.draft),
      checked: !!state.draft.evidence, passed: state.draft.evidence?.passed, approved: !!state.draft.approval };
    const selectionFacts = { status: selected.status, ...(live && { revisionId: live.revisionId }) };
    const facts = { ...describedCatalog(published, described), base, isolation: caseIsolation,
      ...(editSource ? { editSource } : { prior }),
       ...(input.explainOnly && { explainOnly: true }),
      selection: selectionFacts, draft: draftState };
    const liveSource = live && live.sourceDigest !== state.draft?.sourceDigest ? live.source.review.rules : undefined;
    const optional = { unsavedProposal: editSource?.kind === 'proposal' ? undefined : unsavedProposal, liveRules: liveSource };
    const full = offerContext(facts, optional);
    const candidateTool = described.entries.length && guide.prepareCandidateTool(caseIsolation, described.entries, { snapshot: published.snapshot, base });
    let omitOptional = false;
    const result = await runAuthoringTurn({
      provider, state: turn, signal, instructions: guide.instructions, discoverBeforeReply: true,
      input: { id: input.operationId, expectedVersion: turn.version, text: input.text, ...normalizeSendOptions(input) },
      pendingOfferId: pending?.base,
      transcript: authoringTranscript(messagesFor(state.messages, session).reverse().map(message => ({ payload: json(message) }))),
      host: {
        readDraft: () => draft,
        discover: () => omitOptional ? offerContext(facts, optional, true) : full,
        omitOptionalContext() {
          if (omitOptional || (!full.unsavedProposal && !full.liveRules)) return false;
          return omitOptional = true;
        },
      },
      tools: [clarificationTool, ...(candidateTool ? [displayedEdit ? displayedEdit.tool(candidateTool) : candidateTool] : [])],
      hostTools: { prepare_candidate: displayedEdit ? { ...handler, run: (host, args, controls) =>
        displayedEdit.run(args, candidate => handler.run(host, candidate, controls)) } : handler },
      maxProviderCalls: 2, requireDiagnosedRepair: true,
      context: { ...ids, current: async () => await current() && snapshot === fingerprint(),
        async checkpoint({ checkpoint: { preparationRejection: _rejection, branchHintIncluded: _hint, ...checkpoint } }) {
          check();
          if (checkpoint.phase === 'ADMIT') {
            state.messages = [...state.messages.slice(-18), { role: 'user', text: input.text, owner }];
          }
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
    if (result.status === 'BLOCKED' || result.status === 'CANCELLED') {
      if (result.rejection && await current()) {
        check();
         state.messages.push({ role: 'assistant', text: withCorrectionExplanation(result.message, result.correctionExplanation),
           owner, rejection: result.rejection });
        await write('COMPLETE', check);
      }
      throw Object.assign(new AuthoringError(result.code), { diagnostics: result.diagnostics });
    }
    check();
     state.messages.push({ role: 'assistant', text: withCorrectionExplanation(result.message, result.correctionExplanation), owner });
    if (result.proposal) state.proposal = { ...result.proposal, sourceDigest: identity(result.proposal.source),
      authority: { actor, sessionId, baseline: decisionBaseline(state) } };
    await write('COMPLETE', check);
  }

  return {
    async read(session) {
      await authorizeSession(session);
      const state = await store.read() ?? initial();
      await authorizeSession(session);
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
      const action = input && typeof input === 'object' && !types.isProxy(input) && !Array.isArray(input)
        ? Object.getOwnPropertyDescriptor(input, 'action')?.value : undefined;
      input = action === 'revise-settings' ? captureSettingsRevision(input)
        : action === undefined ? null : captureAuthoringInput(input);
      const { actor, sessionId, signal } = session;
      await authorizeSession(session);
      if (!input) throw new AuthoringError('INVALID_COMMAND');
      const { operationId, version } = input;
      if (action === 'send') {
        const { explainOnly: _explain, edit: _edit, ...rest } = input;
        input = { ...rest, ...normalizeSendOptions(input) };
      } else if (action === 'revise-settings') validateSettingsRevision(input);
      else if (Object.hasOwn(input, 'explainOnly') || Object.hasOwn(input, 'edit')) throw new AuthoringError('INVALID_COMMAND');
      requireState([actor, sessionId, operationId].every(value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value))
        && Number.isSafeInteger(version) && version >= 0);
      const request = identity({ actor, sessionId, input });
      const receipt = await store.receipt(operationId);
      const state = await store.read() ?? initial();
      await authorizeSession(session);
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
      let checkConfiguredPlan = false;
      async function validateDraftPlan() {
        const { programs, cases, view } = state.draft.source;
        host.validatePlan(structuredClone({ programs, cases, ...(view && { view }) }));
        await authorizeSession(session);
        signal?.throwIfAborted();
      }
      async function current() {
        const latest = await store.read();
        await authorizeSession(session);
        return !signal?.aborted && (latest?.version ?? 0) === state.version;
      }
      async function write(phase, checkSend) {
        signal?.throwIfAborted();
        await authorizeSession(session);
        const next = { ...state, version: state.version + 1, operationId, request, phase };
        const verify = async () => {
          await authorizeSession(session);
          signal?.throwIfAborted();
          checkSend?.();
          if (checkConfiguredPlan) await validateDraftPlan();
          if (action === 'confirm' || action === 'check' || action === 'revise-settings' || action === 'approve' || action === 'activate') {
            requireState(currentDecision(state.draft));
            if (action === 'confirm' || action === 'check' || action === 'revise-settings') admitted(state.draft);
            else approved(state.draft);
          }
        };
        requireState(await store.append(next, verify));
        state.version = next.version;
      }
      if (action === 'send') {
        await send(state, input, session, write, current);
        await authorizeSession(session);
        return view(state, session);
      }
      else if (action === 'confirm' || action === 'check' || action === 'revise-settings') {
        if (action !== 'check') {
          let next;
          if (action === 'confirm') {
            const proposal = pendingOffer(state, session);
            requireState(proposal);
            const { authority: _authority, ...revision } = proposal;
            next = revision;
          } else {
            requireState(!state.proposal);
            const selected = input.source.kind === 'live' ? (await selection(state)).revision : state.draft;
            requireState(selected?.revisionId === input.source.id && currentDecision(selected));
            const context = inputs();
            const original = admitted(selected, context);
            requireState(original.configDigest !== undefined);
            const source = reviseSettingsSource(selected.source, input);
            const { evidence: _evidence, approval: _approval, execution: _execution, ...revision } = selected;
            next = { ...revision, source, sourceDigest: identity(source) };
            const bundle = admitted(next, context);
            requireState(bundle.configDigest !== original.configDigest);
            const models = source.programs.map(({ entrypoint }) => JSON.parse(bundle.bindings[entrypoint].host.dcmBytes));
            if (models.some(declaresEvaluation))
              validateEvaluationCases(source.programs, source.cases, models, source.view, context.isolation);
            else validateScopedOperations(source.cases, context.isolation, context.catalog.entries);
            for (const [index, scenario] of source.cases.entries())
              validateExpectedRows(scenario.expected, bundle.bundleDigest, identity(scenario), index);
            checkConfiguredPlan = !!host.validatePlan;
            requireState(await current());
          }
          state.draft = { ...next, revisionId: randomUUID(), draftVersion: state.version + 1 };
          delete state.proposal;
          const { revisionId, draftVersion } = state.draft;
          await write(savedReceipt({ revisionId, draftVersion }));
        }
        const revision = state.draft;
        requireState(revision && currentDecision(revision));
        const context = inputs();
        const bundle = admitted(revision, context), cases = [];
        if (action === 'check') checkConfiguredPlan = bundle.configDigest !== undefined && !!host.validatePlan;
        if (checkConfiguredPlan) await validateDraftPlan();
        for (const scenario of revision.source.cases) {
          requireState(await current());
          cases.push(await observe(bundle, scenario, { host, isolation: context.isolation, actor, target: host.id, signal,
            view: revision.source.view }));
        }
        admitted(revision);
        const outcomes = cases.map(item => item.outcome), passed = outcomes.every(result => result.status === 'PASS');
        const eligible = passed && observedLinks(revision.source, cases, context.isolation) && Object.keys(bundle.bindings).every(hook =>
          cases.some(item => item.invocations.some(({ entrypoint }) => entrypoint === hook)));
        const proof = checkReceipt(revision.revisionId, revision.draftVersion, { passed, outcomes }, eligible);
        const evidence = { ...proof, id: proof.evidenceId, cases, bundleDigest: bundle.bundleDigest, sourceDigest: revision.sourceDigest,
          ...(bundle.configDigest !== undefined && { configDigest: bundle.configDigest }) };
        const { approval: _approval, execution: _execution, ...unchecked } = revision;
        state.draft = { ...unchecked, evidence };
      } else if (action === 'approve') {
        const draft = state.draft;
        requireState(draft?.evidence?.eligible && draft.evidence.passed && currentDecision(draft));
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
        requireState(state.draft && currentDecision(state.draft));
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
      await authorizeSession(session);
      return view(state, session);
    },
  };
}
