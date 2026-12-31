import { isDeepStrictEqual } from 'node:util';
import { AuthoringError } from './authoring-provider.mjs';
import { compilerDiagnosticMessage } from './compiler.mjs';
import { digest, json, semanticsIdentity } from './identity.mjs';
import { PreparationError, preparePublishedMiniApp } from './mini-app-preparation.mjs';
import { declaresSettings, isCollectionPreparationPin, supportsSettings } from './preparation-packet.mjs';
import { linkWitness } from './verification.mjs';

function authorizeScope(scope) {
  const result = scope.authorize();
  if (typeof result?.then === 'function') {
    // These component helpers are synchronous; an async guard never grants access here.
    void Promise.resolve(result).catch(() => {});
    throw new AuthoringError('STALE_CONTEXT');
  }
  if (result === false) throw new AuthoringError('STALE_CONTEXT');
}

export function readAuthoringCatalog(publisher, scope) {
  authorizeScope(scope);
  const catalog = publisher.discover(scope);
  if (!catalog || typeof catalog.snapshot !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(catalog.snapshot)
      || !['COMPLETE', 'PARTIAL', 'UNAVAILABLE'].includes(catalog.status) || !Array.isArray(catalog.entries)
      || catalog.entries.length > 64 || catalog.status === 'UNAVAILABLE' && catalog.entries.length)
    throw new AuthoringError('HOST_RESULT_INVALID');
  const encoded = json({ snapshot: catalog.snapshot, status: catalog.status, entries: catalog.entries });
  if (Buffer.byteLength(encoded) > 32768) throw new AuthoringError('CONTEXT_LIMIT');
  authorizeScope(scope);
  return encoded;
}

export function resolvePublishedDefinition(adapter, scope, entries, model, entrypoint) {
  authorizeScope(scope);
  const matchesByIdentity = entries.filter(entry => entry.model?.digest === model && Object.hasOwn(entry.entrypoints ?? {}, entrypoint));
  if (matchesByIdentity.length !== 1) return null;
  const [entry] = matchesByIdentity;
  const definition = adapter.resolveDefinition({ ...scope, model, entrypoint });
  if (!(definition?.dcmBytes instanceof Uint8Array) || digest(definition.dcmBytes) !== model || definition.pins?.modelRef?.digest !== model
      || definition.pins?.hook !== entrypoint) return null;
  const decoded = JSON.parse(definition.dcmBytes);
  const { format, domain, types, entrypoints, capabilities, params } = decoded;
  const configured = declaresSettings(decoded);
  const matches = (format === 'keir-dcm/4' || configured)
    && json(entry) === json({ model: definition.pins.modelRef, format, domain, types, entrypoints, capabilities, ...(configured && { params }) });
  authorizeScope(scope);
  return matches ? definition : null;
}

export function canPrepareWith(adapter) {
  return ['isolation', 'resolveDefinition', 'validatePlan', 'confirm'].every(name => typeof adapter?.[name] === 'function');
}

export function authorizedSelectionHook(hook, selections, entries) {
  return typeof hook === 'string' && !!selections && Object.hasOwn(selections, hook)
    && entries.some(entry => Object.hasOwn(entry?.entrypoints ?? {}, hook));
}

export function displayedCandidateEdit(source, text, {
  fields, resolveParams = () => source.params ?? undefined, checkedGap = false, retainedSettings = false,
} = {}) {
  const string = { type: 'string' };
  const properties = { kind: { ...string, enum: [source.kind] }, id: { ...string, enum: [source.id] },
    quote: string, change: string, changeDefaults: { type: 'boolean' }, ...fields };
  const keys = Object.keys(properties);
  const deny = () => { throw new AuthoringError('INVALID_TOOL_ARGUMENTS'); };
  let frozen;
  return {
    tool(tool) {
      return { ...tool, parameters: { ...tool.parameters,
        properties: { ...tool.parameters.properties, change: {
          type: 'object', properties, required: keys, additionalProperties: false,
        } }, required: [...tool.parameters.required, 'change'] } };
    },
    async run({ change, ...args }, prepare) {
      if (!change || Object.keys(change).length !== keys.length || !keys.every(key => Object.hasOwn(change, key))
          || change.kind !== source.kind || change.id !== source.id
          || typeof change.quote !== 'string' || !change.quote.trim() || !text.includes(change.quote)
          || typeof change.change !== 'string' || !change.change.trim() || !change.change.isWellFormed()
          || Buffer.byteLength(change.change) > 1024 || typeof change.changeDefaults !== 'boolean') deny();
      const params = resolveParams(change);
      const programs = args.candidate?.programs;
      if (!Array.isArray(programs)) deny();
      const settings = programs.map(program => program?.params ?? null);
      const claim = { change, params, settings };
      if (frozen && !isDeepStrictEqual(frozen, claim)) deny();
      if (source.params && !change.changeDefaults) {
        const defaults = source.programs.map(program => JSON.parse(program.source).params ?? null);
        let proposed;
        try { proposed = settings.map(value => value === null ? null : { type: value.type, defaults: JSON.parse(value.defaults) }); }
        catch { deny(); }
        if (!isDeepStrictEqual(defaults, proposed)) deny();
      }
      frozen ??= structuredClone(claim);
      let result;
      try { result = await prepare(args, params, change); }
      catch (error) {
        // An exact edit cannot offer a partially checked replacement.
        if (error instanceof AuthoringError && error.fallback) error.fallback = false;
        throw error;
      }
      const next = result.event?.terminal?.proposal?.source;
      if (next) {
        if (next.review.gaps.length || (!(retainedSettings && params === undefined) && !isDeepStrictEqual(next.params, params))
            || !source.cases.every(({ id, initial, actions }) => next.cases.some(item =>
              item.id === id && isDeepStrictEqual([item.initial, item.actions], [initial, actions])))) deny();
        const same = isDeepStrictEqual([next.programs, next.view ?? null, next.params ?? null],
          [source.programs, source.view, source.params]);
        if (same && !(source.kind === 'proposal' && checkedGap && isDeepStrictEqual(next.agreement, source.agreement)
            && next.cases.length > source.cases.length && isDeepStrictEqual(next.cases.slice(0, source.cases.length), source.cases))) deny();
      }
      return result;
    },
  };
}

function repairIdentity(candidate, { index, path, field: bindingField }) {
  const copy = structuredClone(candidate);
  const program = copy.programs[index];
  let source;
  try { source = JSON.parse(program?.source); } catch { return null; }
  const field = path.at(-1);
  const parent = path.slice(0, -1).reduce((value, key) => Object.hasOwn(value ?? {}, key) ? value[key] : null, source);
  const binding = Object.hasOwn(parent ?? {}, field) && parent[field];
  if (!Object.hasOwn(binding ?? {}, bindingField === 'cel' ? 'cel' : 'literal')) return null;
  const value = binding[bindingField];
  delete binding[bindingField];
  program.source = json(source);
  return { identity: digest(json(copy)), value };
}

function linkClaims(candidate, outcome, index, semantics) {
  const dependencies = candidate.agreement.dependencies;
  const reference = link => {
    const declaration = semantics?.relationships?.[link.relationship];
    if (declaration) return { relationship: link.relationship, from: declaration.from, to: declaration.to,
      fromHook: link.from.hook, toHook: link.to.hook };
  };
  const failed = reference(dependencies[outcome].links[index]);
  if (!failed) return;
  const siblings = dependencies.flatMap(({ links }, row) => links.flatMap((link, position) => {
    if (row === outcome && position === index) return [];
    const claim = reference(link);
    return claim ? [claim] : [];
  }));
  return { outcome, index, failed, siblings };
}

function linkRepair(candidate, outcome, index, semantics) {
  const link = candidate.agreement.dependencies[outcome].links[index];
  const fits = (end, reference, event) => {
    if (event && event !== end.hook) return false;
    const program = candidate.programs.find(({ entrypoint }) => entrypoint === end.hook);
    return [end.hook, ...JSON.parse(program.source).steps.map(({ call }) => call)]
      .some(name => name && (name === reference || reference.startsWith(`${name}.`)));
  };
  const choices = (semantics?.relationships ?? []).flatMap(({ from, to, during, readDuring }, id) =>
    fits(link.from, from, during) && fits(link.to, to, readDuring) ? [id] : []);
  if (!choices.length) return;
  return { outcome, index, choices: choices.includes(link.relationship) ? [link.relationship] : choices };
}

function correctsLink({ outcome, index, choices }, before, after) {
  const first = structuredClone(before), second = structuredClone(after);
  const earlier = first.candidate.agreement.dependencies[outcome].links;
  const later = second.candidate.agreement.dependencies?.[outcome]?.links;
  const previous = earlier[index], next = later?.[index];
  if (!next || isDeepStrictEqual(previous, next) || !choices.includes(next.relationship)
      || previous.from.hook !== next.from.hook || previous.to.hook !== next.to.hook) return false;
  later[index] = previous;
  return isDeepStrictEqual(first, second);
}

const caseProblems = {
  TYPE_MISMATCH: 'The value does not match the declared case schema.',
  OPERATION_ARGUMENTS_INVALID: 'The action arguments are not valid for that operation, such as a time outside the declared UTC form.',
};

const shown = value => { const text = json(value); return text.length > 160 ? `${text.slice(0, 160)}…` : text; };
function failureHint(failures) {
  const lines = failures.slice(0, 4).map(({ id, step, expected, observed }) => `- Example ${id}, action ${step}: ${Object.keys(expected)
    .filter(name => json(expected[name]) !== json(observed[name])).map(name => `expected ${name} ${shown(expected[name])}, got ${shown(observed[name])}`).join('; ')}.`);
  return `The examples ran in isolation and gave other results than expected.\n${lines.join('\n')}\nThese examples are unchanged from the saved version: ${failures.map(({ id }) => id).join(', ')}. For each one, decide from the person's request alone. If the request changes the result, replace only that example, under the same ID and in the same place, and send everything else unchanged. If the request does not change it, the program is wrong and cannot be corrected here: do not replace the example, and reply that the change could not be prepared.`;
}
const missing = { never: 'nothing shows this happening', always: 'nothing shows this not happening', condition: 'nothing shows what happens when only this is not met',
  value: 'nothing shows this value', handler: 'nothing shows this rejection', evaluation: 'no example distinguishes this changed result' };
const gapHint = gaps => `The examples pass, but they do not show every part of the programs:\n${gaps.slice(0, 16)
  .map(({ kind, rule, what }) => `- ${rule}. ${what}: ${missing[kind]}.`).join('\n')}\nAdd examples after the existing ones to show these parts. Keep the existing examples, the programs and everything else unchanged. If you cannot provide an example for a required part, explain that instead of removing it.`;

const rejectionCodes = new Set(['INVALID_CANDIDATE', 'DATAFLOW_UNAVAILABLE', 'TYPE_MISMATCH',
  'OPERATION_ARGUMENTS_INVALID', 'CAPABILITY_UNAVAILABLE', 'REVIEW_UNAVAILABLE', 'CANDIDATE_TOO_LARGE',
  'CASE_COVERAGE_UNAVAILABLE', 'EXAMPLES_FAILED', 'EXAMPLES_UNAVAILABLE', 'EXAMPLES_INCOMPLETE',
  'REPAIR_CHANGED_CANDIDATE', 'INVALID_EVALUATION_VIEW', 'EVALUATION_OUTPUT_REQUIRED', 'SELECTION_OCCUPIED', 'LINK_UNAVAILABLE']);

function evaluationGapHint(hint, gaps, altered, rules) {
  const affected = new Set();
  for (const { kind, what, copyId } of gaps) {
    if (kind !== 'evaluation') continue;
    const index = altered[copyId].index;
    if (rules?.[index]?.returns?.some(({ label }) => label === what)) affected.add(index);
  }
  if (!affected.size) return hint;
  const outputs = [...affected].map(index => `Program ${index + 1} returns:\n${rules[index].returns
    .map(({ label, value }) => `- ${label}: ${value}`).join('\n')}`).join('\n');
  const expanded = `${hint}\n\n${outputs}\nCompare the existing examples with these outcomes. Append only missing, feasible inputs, including default or hidden outcomes where applicable. Write expected results independently from the person's request. Then call prepare_candidate once with the full candidate.`;
  return Buffer.byteLength(expanded) <= 4096 ? expanded : hint;
}

export function miniAppAuthoringHandler(packet, { compiler, check, resolveDefinition, validatePlan, target, base, snapshot, isolation, isolationDigest, hostId, described, examine, names, saved, comparison = saved, params, admit, kind = 'keir.prepared-mini-app/1' }) {
  // One follow-up for each message: a correction of the reported place, added examples, or replaced saved examples.
  let retry, tested;
  const refuse = (cause, path, hint, fallback, facts) => Object.defineProperty(Object.assign(new AuthoringError('INVALID_TOOL_ARGUMENTS'), {
    diagnostics: [{ code: cause.code, path }], repairHint: hint, stopRepair: !hint, ...(fallback !== undefined && { fallback }),
  }), 'preparationRejection', {
    value: { code: rejectionCodes.has(cause.code) ? cause.code : 'OTHER', ...facts },
  });
  return {
    invalidOfferCode: 'SHARED_OFFER_INVALID',
    retainOfferDiagnostic: true,
    async run(_host, args, { signal, wording }) {
      let candidate;
      const facts = {};
      try {
        const current = supportsSettings(packet) || isCollectionPreparationPin(packet.manifestDigest) ? described() : undefined;
        const parsed = packet.readCandidate(args, isolation, current?.entries);
        candidate = parsed.candidate;
        const { problem } = parsed;
        if (!candidate) throw Object.assign(new PreparationError('INVALID_CANDIDATE', problem.path), { expected: problem.expected });
        facts.caseCount = candidate.cases.length;
        const repaired = retry?.slot && repairIdentity(candidate, retry.slot);
        if (retry && !(retry.slot ? repaired?.identity === retry.identity && repaired.value !== retry.value
           : retry.link ? correctsLink(retry.link, retry.args, args)
           : !isDeepStrictEqual(retry.args, args) && (retry.replace ? packet.replacesOnly(retry.replace, retry.args, args)
            : packet.correctsOnly(retry.path, retry.args, args))))
          throw new PreparationError('REPAIR_CHANGED_CANDIDATE', '/programs');
         if (retry?.path === '/cases' && !retry.replace)
           facts.appendedCaseCount = candidate.cases.length - retry.args.candidate.cases.length;
         wording?.check(candidate, params, true);
         const { programs, agreement, cases } = candidate;
        const { semantics, entries } = current ?? described(), hidden = packet.undescribedUse(programs, entries);
        if (hidden) throw new PreparationError('CAPABILITY_UNAVAILABLE', hidden);
         const prepared = await preparePublishedMiniApp(candidate, { compiler, resolveDefinition, validatePlan, signal, check,
            useHostRegistry: !!hostId, admit, packet, isolation, params });
         wording?.check(candidate, prepared.params);
        const artifacts = Object.fromEntries(Object.entries(prepared.artifacts).map(([hook, bytes]) => [hook, Buffer.from(bytes).toString('utf8')]));
        const labels = names?.(), review = packet.reviewPrograms(programs, entries, semantics, labels, candidate.view);
         if (review.problem) throw Object.assign(new PreparationError('REVIEW_UNAVAILABLE', review.problem.path), { expected: review.problem.expected });
        const links = packet.reviewDependencies?.(candidate, entries, semantics, isolation);
         if (links?.problem) {
           const cause = new PreparationError('LINK_UNAVAILABLE', links.problem);
           const position = /^\/agreement\/dependencies\/(\d+)\/links\/(\d+)$/.exec(links.problem);
           if (position) {
             const outcome = Number(position[1]), index = Number(position[2]);
             cause.linkClaims = linkClaims(candidate, outcome, index, semantics);
             if (!retry) cause.link = linkRepair(candidate, outcome, index, semantics);
           }
           throw cause;
        }
        // Added examples cannot hide what the earlier ones already showed, so only the open parts of the same programs run again.
         // Copy IDs use the same order with either set of labels. Reuse only for the same resolved settings.
         const plan = json({ programs, view: candidate.view, configDigest: prepared.configDigest });
        const open = tested?.plan === plan && tested.open;
         const altered = packet.alteredPrograms(programs, entries, semantics, undefined, prepared.params).map((copy, copyId) => ({ ...copy, copyId }));
         const named = labels ? packet.alteredPrograms(programs, entries, semantics, labels, prepared.params) : altered;
         const { status, at, failures, gaps, priorContradiction } = await examine({
          programs, cases, artifacts, ...(candidate.view && { view: candidate.view }),
           ...(prepared.preparation && { preparation: prepared.preparation }),
           ...(prepared.params !== undefined && { params: prepared.params }),
           ...(links?.witnesses.length && { linkWitnesses: links.dependencies.flatMap(({ links }) =>
             links.map(link => linkWitness(link, isolation))) }),
        }, open ? altered.filter(copy => open.has(copy.copyId)) : altered, { signal });
        const unshown = gaps?.filter(({ checked }) => checked) ?? [];
        if (unshown.length) {
          facts.checkedGapCount = Math.min(unshown.length, 65535);
          facts.checkedGaps = unshown.slice(0, 16).filter(({ copyId }) => Number.isSafeInteger(copyId) && copyId >= 0 && copyId <= 65535)
            .map(({ kind, copyId }) => ({ kind: Object.hasOwn(missing, kind) ? kind : 'OTHER', copyId }));
        }
         if (at !== undefined)
           throw Object.assign(new PreparationError('EXAMPLES_UNAVAILABLE', `/cases/${at}`), { priorContradiction });
        const earlier = saved?.() ?? [];
        if (status === 'FAILED') {
          // An example of the saved version can contradict what the person now asks for. Only such an example may get a new expected result.
          const replace = failures.map(({ id }) => id), carried = replace.every(id =>
            isDeepStrictEqual(cases.find(scenario => scenario.id === id), earlier.find(scenario => scenario.id === id)));
          throw Object.assign(new PreparationError('EXAMPLES_FAILED', '/cases'), carried && { hint: failureHint(failures), replace });
        }
        const compared = comparison?.() ?? [];
        const examples = packet.changedExamples(compared, cases);
        if (compared.length) for (const { id } of cases) if (!compared.some(scenario => scenario.id === id)) examples.push({ id, kept: true, added: true, changes: [] });
        // The person sees names. The provider is sent only the identities it already has.
        const shown = gaps.map(({ copyId, ...gap }) => ({ ...gap, rule: named[copyId].rule, what: named[copyId].what }));
        const proposal = { kind, target, base, snapshot: snapshot(), isolationDigest,
           ...(hostId && { hostId }),
            source: { parameters: { kind }, programs, agreement, cases, review: { rules: review.rules, gaps: shown,
              ...(links?.dependencies && { dependencies: links.dependencies }), ...(examples.length && { examples }) },
             ...(prepared.preparation && { preparation: prepared.preparation, ...(candidate.view && { view: candidate.view }) }),
             ...(prepared.params !== undefined && { params: prepared.params }),
             ...(semantics && { semantics: semanticsIdentity(semantics) }) },
          artifacts, bundleDigest: prepared.bundleDigest };
        if (Buffer.byteLength(json(proposal)) > 65536) throw new PreparationError('CANDIDATE_TOO_LARGE', '/candidate');
        const terminal = { status: 'AWAITING_USER', proposal, message: 'Review what this proposal would do and what should happen in the examples. It hasn’t been saved as a draft.' };
        // More examples cannot help when a refusal or an action could not be tested at all.
        if (status === 'UNAVAILABLE') throw new PreparationError('EXAMPLES_UNAVAILABLE', '/cases');
        if (unshown.length && !retry && cases.length < 16) {
          tested = { plan, open: new Set(gaps.map(gap => gap.copyId)) };
          retry = { path: '/cases', args: structuredClone(args) };
          let hint = gapHint(unshown);
          if (unshown.some(({ kind }) => kind === 'evaluation')) {
            const providerReview = labels ? packet.reviewPrograms(programs, entries, semantics, undefined, candidate.view) : review;
            const expanded = evaluationGapHint(hint, unshown, altered, providerReview.rules);
            facts.expandedBranchHint = expanded !== hint;
            hint = expanded;
          }
          throw refuse({ code: 'EXAMPLES_INCOMPLETE' }, '/cases', hint, status === 'PASSED' && terminal, facts);
        }
        if (status !== 'PASSED') throw new PreparationError('EXAMPLES_INCOMPLETE', '/cases');
        return { event: { result: { saved: false }, terminal } };
      } catch (cause) {
        if (!(cause instanceof PreparationError)) throw cause;
        const slot = !retry && cause.repair, first = !retry;
        const path = cause.path;
        if (wording && !wording.canRepair(slot)) throw refuse(cause, path, undefined, false, facts);
        let hint;
        if (slot) {
          const original = repairIdentity(candidate, slot);
          if (original) {
            retry = { slot, ...original };
            const location = `/programs/${slot.index}/source/${slot.path.join('/')}`;
            if (slot.field === 'cel') {
              hint = `The compiler rejected the expression at ${location}/cel: ${cause.code}. ${compilerDiagnosticMessage(cause.code)}`
                + ' Change only that CEL expression; keep all other fields, cases and expected results unchanged.';
            } else {
              const annotation = slot.expectedType === 'String' ? 'Remove the type annotation.' : `Use the declared type ${slot.expectedType}.`;
              hint = `The literal at ${location} requires ${slot.expectedType}. ${annotation} Keep its value, all other source, cases and scope unchanged.`;
            }
          }
        } else if (first && cause.link) {
          retry = { link: cause.link, args: structuredClone(args) };
          hint = `The declared relationship or its example at ${path} did not verify. Correct only this link using a scoped relationship index (${cause.link.choices.join(', ')}), the exact steps and an existing ordered example. Keep both events and the same dependency; do not make it independent. If you cannot show that dependency, explain what is missing.`;
        } else if (first && cause.hint) {
          retry = { path, args: structuredClone(args), replace: cause.replace };
          hint = cause.hint;
        } else if (first && (cause.code === 'INVALID_CANDIDATE' && cause.expected
              || caseProblems[cause.code] && /^\/cases\/\d+\/actions\//.test(path))
            && !/^(?:\/candidate)?\/programs\/.*\/(?:args|let|record|return)$/.test(path)
            && packet.correctsOnly(path, args, args)) {
          // The compiler, the review, the case declarations or the wire rejected one place. Only that place may change.
          retry = { path, args: structuredClone(args) };
          hint = `${cause.expected ? `${path} needs ${cause.expected}.` : path.startsWith('/cases/')
            ? `${path} was rejected: ${cause.code}. ${caseProblems[cause.code]}`
            : `The compiler rejected ${path}: ${cause.code}. ${compilerDiagnosticMessage(cause.code)}`} Correct only that place and keep ${
            path.includes('/cases/') ? 'every expected result' : 'the agreed behavior'}. Send everything else unchanged.`;
        }
         // A contradiction invalidates this turn's provisional result, even if the earlier examples passed.
         const error = refuse(cause, path, hint, cause.code === 'EXAMPLES_FAILED' || cause.priorContradiction ? false : undefined, facts);
         if (cause.linkClaims) Object.defineProperty(error, 'linkClaims', { value: cause.linkClaims });
         if (wording && hint) error.wordingRepair = true;
        throw error;
      }
    },
  };
}
