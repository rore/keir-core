import { compareMiniApp } from '@keir/runtime-node/mini-app';
import { randomUUID } from 'node:crypto';
import { AuthoringError } from './authoring-provider.mjs';
import { admitPublishedMiniApp, compileBatchInTurn, PreparationError } from './mini-app-preparation.mjs';
import { digest, json } from './identity.mjs';
import { CURRENT_EVALUATION_PACKET_PIN, declaresEvaluation, declaresSettings, EVALUATION_PACKET_PIN, isCurrentPreparation,
  isEvaluationPreparationPin, isSettingsPreparationPin, isSharedPreparationPin, SETTINGS_PACKET_PIN, supportsEvaluation, supportsSettings } from './preparation-packet.mjs';

export function witnessesLink({ from, to }, { actions }, invocations, isolation) {
  if (!Array.isArray(invocations)) return false;
  const steps = new Map(actions.map(({ id, operation }, index) => {
    const hooks = isolation?.operations.find(item => item.id === operation)?.entrypoints ?? [];
    return [id, { index, shared: hooks.includes(from) && hooks.includes(to) }];
  }));
  return invocations.some((first, index) => first.entrypoint === from && steps.has(first.step)
    && invocations.slice(index + 1).some(last => last.entrypoint === to && steps.has(last.step)
      && (first.step === last.step || !steps.get(first.step).shared && !steps.get(last.step).shared
        && steps.get(first.step).index < steps.get(last.step).index)));
}

export async function verifyProposal(packet, prepared, altered, { compiler, resolveDefinition, hostId, isolation, check, signal, run }) {
  const models = prepared.programs.map(({ model, entrypoint }) => JSON.parse(resolveDefinition(model, entrypoint).dcmBytes));
  const configured = models.some(declaresSettings);
  const shared = isSharedPreparationPin(packet.manifestDigest);
  if (shared && prepared.preparation !== packet.manifestDigest) throw new PreparationError('REVIEW_UNAVAILABLE', '/programs');
  if (configured && (!supportsSettings(packet) || !shared && prepared.preparation !== SETTINGS_PACKET_PIN))
    throw new PreparationError('SETTINGS_PACKET_REQUIRED', '/programs');
  const evaluationPin = isCurrentPreparation(packet) ? CURRENT_EVALUATION_PACKET_PIN : EVALUATION_PACKET_PIN;
  if (!configured && models.some(declaresEvaluation) && (!supportsEvaluation(packet) || !shared && prepared.preparation !== evaluationPin))
    throw new PreparationError('EVALUATION_PACKET_REQUIRED', '/programs');
  const unseen = new Set(prepared.linkWitnesses ?? []);
  let firstFailedAt = Infinity;
  const verdict = await packet.verifyExamples(prepared, altered, {
    async run(input) {
      const context = { ...input, preparation: prepared.preparation };
      const bundle = configured || unseen.size ? readBundle({ ...context, params: prepared.params }, resolveDefinition) : undefined;
      const observed = await run(configured ? { ...context, params: structuredClone(bundle.params) } : context);
      if (bundle && !validInvocations(bundle, input.scenario.actions, observed?.invocations, isolation))
        throw new PreparationError('INVALID_INVOCATION_EVIDENCE', '/cases');
      if (!input.altered && observed?.outcome?.status === 'PASS') {
        for (const link of unseen) if (link.example === input.scenario.id && witnessesLink(link, input.scenario, observed.invocations, isolation)) unseen.delete(link);
      }
      if (!input.altered && observed?.outcome?.status === 'FAIL') {
        const at = prepared.cases.indexOf(input.scenario);
        if (at >= 0) firstFailedAt = Math.min(firstFailedAt, at);
      }
      return observed;
    },
    async compile(copies, deadline) {
      const definitions = prepared.programs.map(({ model, entrypoint }) => resolveDefinition(model, entrypoint));
      const compiled = await compileBatchInTurn(compiler, copies.map(({ index, program }) => ({ source: Buffer.from(program.source), definition: definitions[index] })),
        { signal, deadline, ...(hostId && { resolveTrustedDefinition: pins => resolveDefinition(pins.modelRef.digest, pins.hook) }) });
      return compiled.map(({ artifact }) => artifact && Buffer.from(artifact).toString('utf8'));
    },
    check(error) {
      if (!error) check();
      else if (signal?.aborted || error instanceof AuthoringError) throw error;
    },
  });
  if (unseen.size && ['PASSED', 'UNPROVED'].includes(verdict.status)) throw new PreparationError('LINK_UNAVAILABLE', '/agreement/dependencies');
  // The checker only advances past a report that it accepted as complete.
  // An unavailable report cannot hide an earlier contradiction or count as one itself.
  if (verdict.status === 'UNAVAILABLE' && firstFailedAt < verdict.at) return { ...verdict, priorContradiction: true };
  return verdict;
}

export function readBundle({ programs, artifacts, preparation, params }, resolveDefinition) {
  const bytes = Object.fromEntries(Object.entries(artifacts).map(([hook, value]) => [hook, Buffer.from(value)]));
  const bundle = admitPublishedMiniApp(programs, bytes, resolveDefinition, true, undefined, params);
  if (isSharedPreparationPin(preparation)) return bundle;
  if (bundle.configDigest !== undefined) {
    if (!isSettingsPreparationPin(preparation)) throw new PreparationError('SETTINGS_PACKET_REQUIRED', '/programs');
  } else {
    const evaluation = Object.values(bundle.bindings).some(({ host }) => declaresEvaluation(JSON.parse(host.dcmBytes)));
    if (evaluation ? !isEvaluationPreparationPin(preparation) : preparation !== undefined)
      throw new PreparationError('EVALUATION_PACKET_REQUIRED', '/programs');
  }
  return bundle;
}

export function validInvocations(bundle, actions, invocations, isolation) {
  if (!Array.isArray(invocations) || invocations.length > actions.length * Object.keys(bundle.bindings).length) return false;
  const { configDigest } = bundle;
  const configured = configDigest !== undefined;
  if (configured && (typeof configDigest !== 'string' || !/^sha256:[a-f0-9]{64}$/.test(configDigest))) return false;
  const seen = new Set();
  let previous = -1;
  for (const invocation of invocations) {
    if (!invocation || Object.keys(invocation).length !== (configured ? 3 : 2)
        || !Object.hasOwn(invocation, 'step') || !Object.hasOwn(invocation, 'entrypoint')) return false;
    if (configured && (!Object.hasOwn(invocation, 'configDigest') || invocation.configDigest !== configDigest)) return false;
    const { step, entrypoint } = invocation;
    const index = actions.findIndex(action => action.id === step);
    if (index < 0 || index < previous || typeof entrypoint !== 'string' || !Object.hasOwn(bundle.bindings, entrypoint)) return false;
    if (isolation && !isolation.operations.find(({ id }) => id === actions[index].operation)?.entrypoints?.includes(entrypoint))
      return false;
    const identity = json([step, entrypoint]);
    if (seen.has(identity)) return false;
    seen.add(identity);
    previous = index;
  }
  const evaluations = Object.entries(bundle.bindings).flatMap(([hook, { host }]) => host?.dcmBytes
    && JSON.parse(host.dcmBytes).entrypoints[hook]?.consumer?.kind === 'EVALUATION' ? [hook] : []);
  for (const { id, operation } of actions) {
    const offered = isolation?.operations.find(item => item.id === operation)?.entrypoints;
    if (evaluations.some(hook => offered?.includes(hook) && !seen.has(json([id, hook])))) return false;
  }
  return true;
}

export async function observeHost(bundle, { initial, actions, caseDigest, host, isolation, actor, target, signal, check }) {
  const artifacts = Object.fromEntries(Object.entries(bundle.bindings).map(([name, binding]) => [name, Buffer.from(binding.artifact)]));
  const result = await host.observeCase({ actor, target, signal, initial: structuredClone(initial), actions: structuredClone(actions),
    caseDigest, artifacts, manifestBytes: Buffer.from(bundle.manifestBytes),
    ...(bundle.configDigest !== undefined && { params: structuredClone(bundle.params) }) });
  signal?.throwIfAborted();
  check?.();
  if (result?.bundleDigest !== bundle.bundleDigest || result.caseDigest !== caseDigest)
    throw new PreparationError('ARTIFACT_MISMATCH', '/cases');
  const { rows, invocations } = result;
  if (!validInvocations(bundle, actions, invocations, isolation)) throw new PreparationError('INVALID_INVOCATION_EVIDENCE', '/cases');
  host.validateTrace?.({ actions, invocations, rows });
  return result;
}

export async function observe(bundle, scenario, options) {
  const { initial, actions, expected } = scenario;
  const caseDigest = digest(json(scenario));
  const { rows, invocations } = await observeHost(bundle, { ...options, initial, actions, caseDigest });
  const identity = { bundleDigest: bundle.bundleDigest, caseDigest };
  const outcome = compareMiniApp({ ...identity, rows: expected }, { ...identity, rows });
  return { caseDigest, rows, invocations, outcome };
}

export function savedReceipt(identity) {
  return { status: 'SAVED_UNCHECKED', evidenceId: null, passed: null, eligible: null, ...identity };
}

// The caller commits this receipt in the same transaction as the report.
export function checkReceipt(revisionId, draftVersion, report, eligible) {
  return { revisionId, draftVersion, evidenceId: randomUUID(), passed: report.passed, eligible,
    status: report.passed ? 'CHECKED' : report.outcomes.some(({ status }) => status === 'FAIL') ? 'CHECK_FAILED' : 'CHECK_INCONCLUSIVE' };
}
