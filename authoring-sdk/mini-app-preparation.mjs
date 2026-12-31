import { compareMiniApp, prepareMiniApp } from '@keir/runtime-node/mini-app';
import Ajv from 'ajv';
import { admissionModel, canonicalSourceDigest, digest, json } from './identity.mjs';
import { isCompilerDiagnosticCode, sourceBindingRepair } from './compiler.mjs';
import { CURRENT_EVALUATION_PACKET_PIN, declaresEvaluation, declaresReviewText, declaresSettings, EVALUATION_PACKET_PIN, isCollectionPreparationPin,
  isCurrentPreparation, preparationPinForView, SETTINGS_PACKET_PIN, supportsEvaluation, supportsReviewText, supportsSettings } from './preparation-packet.mjs';
import { checkCollectionRows, validCollection, validCollectionOutputs } from './review-collection.mjs';

export class PreparationError extends Error {
  constructor(code, path) {
    super(code);
    this.code = code;
    this.path = path;
  }
}

// The compiler runs one job at a time and refuses a second one, so callers wait for their turn.
const turns = new WeakMap();
function inTurn(compiler, job) {
  const turn = (turns.get(compiler) ?? Promise.resolve()).then(job);
  turns.set(compiler, turn.catch(() => {}));
  return turn;
}
export const compileInTurn = (compiler, source, options) => inTurn(compiler, () => compiler.compile(source, options));
export const compileBatchInTurn = (compiler, jobs, options) => inTurn(compiler, () => compiler.compileBatch(jobs, options));

const schemas = new Ajv({ ownProperties: true, addUsedSchema: false });
function compileScopedSchema(schema, path = '/cases') {
  if (typeof schema !== 'boolean' && (!schema || typeof schema !== 'object' || Array.isArray(schema)))
    throw new PreparationError('INVALID_ISOLATION_DECLARATION', path);
  try { return schemas.compile(schema); }
  catch { throw new PreparationError('INVALID_ISOLATION_DECLARATION', path); }
  finally { if (typeof schema !== 'boolean') schemas.removeSchema(schema); }
}

export function validateFixedIsolation(isolation, hooks) {
  function recordSchema(schema, path, needsFacts = false) {
    const validate = compileScopedSchema(schema, path);
    const choices = Object.hasOwn(schema, 'const') ? [schema.const] : schema.enum;
    if (choices && !choices.some(value => value !== null && typeof value === 'object' && !Array.isArray(value)
        && (!needsFacts || Object.keys(value).length > 0) && validate(value)))
      throw new PreparationError('INVALID_ISOLATION_DECLARATION', path);
    const types = [schema?.type].flat();
    const closedEmpty = schema?.additionalProperties === false
      && !Object.keys(schema.properties ?? {}).length && !Object.keys(schema.patternProperties ?? {}).length;
    if (schema === false || (schema?.type !== undefined && !types.includes('object'))
        || (needsFacts && (closedEmpty || schema?.maxProperties === 0)))
      throw new PreparationError('INVALID_ISOLATION_DECLARATION', path);
  }
  if (!Array.isArray(isolation?.operations)) throw new PreparationError('INVALID_ISOLATION_DECLARATION', '/host/isolation/operations');
  recordSchema(isolation.initial, '/host/isolation/initial');
  const ids = new Set();
  for (const [index, operation] of isolation.operations.entries()) {
    const path = `/host/isolation/operations/${index}`;
    if (typeof operation?.id !== 'string' || !/^[A-Za-z][A-Za-z0-9.]{0,99}(?![\s\S])/.test(operation.id) || ids.has(operation.id))
      throw new PreparationError('INVALID_ISOLATION_DECLARATION', `${path}/id`);
    ids.add(operation.id);
    if (!Array.isArray(operation.entrypoints) || new Set(operation.entrypoints).size !== operation.entrypoints.length
        || Array.from(operation.entrypoints).some(hook => !hooks.has(hook)))
      throw new PreparationError('INVALID_ISOLATION_DECLARATION', `${path}/entrypoints`);
    if (Object.hasOwn(operation, 'nestedInvocation')) {
      const edge = operation.nestedInvocation;
      if (!edge || Object.keys(edge).length !== 4 || edge.version !== 1 || edge.from === edge.to
          || !operation.entrypoints.includes(edge.from) || !operation.entrypoints.includes(edge.to)
          || typeof edge.capability !== 'string' || !edge.capability)
        throw new PreparationError('INVALID_ISOLATION_DECLARATION', `${path}/nestedInvocation`);
    }
    recordSchema(operation.input, `${path}/input`);
    recordSchema(operation.observation, `${path}/observation`, true);
  }
}

export function validateScopedOperations(cases, isolation, entries, { checkExpected = true } = {}) {
  if (!Array.isArray(isolation?.operations)) throw new PreparationError('INVALID_ISOLATION_DECLARATION', '/cases');
  const operations = new Map(isolation.operations.map(operation => [operation?.id, operation]));
  if (operations.size !== isolation.operations.length) throw new PreparationError('INVALID_ISOLATION_DECLARATION', '/cases');
  const publishedHooks = new Set(entries.flatMap(entry => Object.keys(entry?.entrypoints ?? {})));
  const validateInitial = compileScopedSchema(isolation.initial), validators = new Map();
  for (const [index, { initial, actions, expected }] of cases.entries()) {
    if (!validateInitial(initial)) throw new PreparationError('TYPE_MISMATCH', `/cases/${index}/initial`);
    for (const [step, action] of actions.entries()) {
      const path = `/cases/${index}/actions/${step}`;
      const operation = operations.get(action.operation);
      if (!operation) throw new PreparationError('OPERATION_NOT_AVAILABLE', `${path}/operation`);
      if (!validators.has(action.operation)) {
        if (!Array.isArray(operation.entrypoints) || new Set(operation.entrypoints).size !== operation.entrypoints.length
            || operation.entrypoints.some(hook => !publishedHooks.has(hook)))
          throw new PreparationError('INVALID_ISOLATION_DECLARATION', `${path}/operation`);
        validators.set(action.operation, { input: compileScopedSchema(operation.input), observation: compileScopedSchema(operation.observation) });
      }
      const { input, observation } = validators.get(action.operation);
      if (!input(action.args)) throw new PreparationError('TYPE_MISMATCH', `${path}/args${input.errors[0].instancePath}`);
      if (checkExpected && !observation(expected?.[step]?.facts))
        throw new PreparationError('TYPE_MISMATCH', `/cases/${index}/expected/${step}/facts${observation.errors[0].instancePath}`);
    }
  }
}

// The caller parses the Core wire, owns the base/snapshot check and supplies
// current published definitions and the native case validator.
export async function preparePublishedMiniApp(candidate, { compiler, resolveDefinition, validatePlan, check, signal, useHostRegistry, admit, packet, isolation, params: priorParams }) {
  check(candidate);
  // Freeze the independent expectations before compilation can return anything.
  const cases = candidate.cases.map(scenario => {
    const frozen = json(scenario);
    return { digest: digest(frozen), frozen };
  });
  if (candidate.view !== undefined) {
    const { collection, ...view } = candidate.view ?? {};
    if (!supportsEvaluation(packet) || !packet.validView(view) || Object.hasOwn(candidate.view, 'collection')
        && (!isCollectionPreparationPin(packet.manifestDigest) || isolation?.collection?.entrypoint !== view.entrypoint
          || !validCollection(collection, isolation.collection.fields, view.sections)))
      throw new PreparationError('INVALID_EVALUATION_VIEW', '/view');
  }
  validatePlan(candidate.programs, cases.map(({ frozen }) => JSON.parse(frozen)), candidate.view);
  const definitions = candidate.programs.map(({ model, entrypoint }, index) => {
    const definition = resolveDefinition(model, entrypoint);
    if (!definition || definition.pins.modelRef.digest !== model || definition.pins.hook !== entrypoint)
      throw new PreparationError('MODEL_NOT_AVAILABLE', `/programs/${index}/model`);
    return definition;
  });
  const models = definitions.map(definition => JSON.parse(definition.dcmBytes));
  const configured = models.some(declaresSettings), evaluation = models.some(declaresEvaluation);
  const reviewText = models.some(declaresReviewText);
  if (reviewText && !supportsReviewText(packet))
    throw new PreparationError('REVIEW_UNAVAILABLE', '/programs');
  if (configured && !supportsSettings(packet))
    throw new PreparationError('SETTINGS_PACKET_REQUIRED', '/programs');
  if (evaluation && !supportsEvaluation(packet))
    throw new PreparationError('EVALUATION_PACKET_REQUIRED', '/programs');
  if (candidate.view !== undefined && !evaluation)
    throw new PreparationError('INVALID_EVALUATION_VIEW', '/view');
  if (evaluation) validateEvaluationCases(candidate.programs, candidate.cases, models, candidate.view, isolation);
  const artifacts = {};
  for (const [index, { source, entrypoint }] of candidate.programs.entries()) {
    check(candidate);
    const definition = definitions[index];
    const result = await compileInTurn(compiler, Buffer.from(source), { definition, signal,
      ...(useHostRegistry && { resolveTrustedDefinition: pins => resolveDefinition(pins.modelRef.digest, pins.hook) }) });
    check(candidate);
    if (!result.artifact) {
      const diagnostic = result.diagnostics?.[0];
      const code = isCompilerDiagnosticCode(diagnostic?.code) ? diagnostic.code : 'COMPILER_FAILED';
      const location = /^\/source(?:\/[A-Za-z0-9]+)*$/.test(diagnostic?.path) ? diagnostic.path.slice(7) : '';
      const error = new PreparationError(code, `/programs/${index}/source${location}`);
      if (diagnostic) {
        try {
          const repair = sourceBindingRepair(diagnostic, JSON.parse(source), definition);
          if (repair) error.repair = { index, ...repair };
        } catch { /* An unreadable slot cannot be repaired automatically. */ }
      }
      throw error;
    }
    artifacts[entrypoint] = result.artifact;
  }
  // Only a new proposal materializes defaults. Saved revisions must carry
  // their complete values explicitly, including when they match the defaults.
  const params = configured ? priorParams ?? JSON.parse(Buffer.from(artifacts[candidate.programs[0].entrypoint]).toString('utf8')).params?.defaults : undefined;
  const bundle = admitPublishedMiniApp(candidate.programs, artifacts, resolveDefinition, useHostRegistry, admit, params);
  for (const [index, { digest: caseDigest, frozen }] of cases.entries())
    validateExpectedRows(JSON.parse(frozen).expected, bundle.bundleDigest, caseDigest, index);
  check(candidate);
  const evaluationPin = isCurrentPreparation(packet) ? CURRENT_EVALUATION_PACKET_PIN : EVALUATION_PACKET_PIN;
  const preparation = packet?.reviewDependencies ? preparationPinForView(packet, candidate.view, configured, reviewText)
    : configured ? SETTINGS_PACKET_PIN : evaluation ? evaluationPin : undefined;
  return { bundleDigest: bundle.bundleDigest, artifacts, cases, ...(preparation && { preparation }),
    ...(configured && { params: bundle.params, configDigest: bundle.configDigest }) };
}

export function validateExpectedRows(expected, bundleDigest, caseDigest, index) {
  const identity = { bundleDigest, caseDigest };
  const result = compareMiniApp({ ...identity, rows: expected }, {
    ...identity, rows: expected.map(({ step }) => ({ step, state: 'UNKNOWN' })),
  });
  if (result.status !== 'INCONCLUSIVE') throw new PreparationError('CASE_EXPECTATIONS_INVALID', `/cases/${index}/expected`);
}

export function validateEvaluationCases(programs, cases, models, view, isolation) {
  const evaluated = programs.flatMap(({ entrypoint }, index) => {
    const model = models[index], hook = model.entrypoints[entrypoint];
    return hook?.consumer?.kind === 'EVALUATION' ? [{ entrypoint, fields: model.types[hook.output].fields, model }] : [];
  });
  const sections = new Set(view?.sections.map(({ id }) => id)), covered = new Set(), shown = new Set();
  if (evaluated.length) validateScopedOperations(cases, isolation, models);
  if (view) {
    const evaluation = evaluated.find(({ entrypoint }) => entrypoint === view.entrypoint);
    if (evaluation?.fields[view.sectionField] !== 'String')
      throw new PreparationError('INVALID_EVALUATION_VIEW', '/view/sectionField');
    if (view.collection) {
      const declaration = isolation.collection;
      const { visibleField, reasonField } = declaration;
      if (evaluation.fields[visibleField] !== 'Boolean' || evaluation.fields[reasonField] !== 'String'
          || reasonField === view.sectionField || !validCollectionOutputs(view, declaration, evaluation.model))
        throw new PreparationError('INVALID_EVALUATION_VIEW', '/view/collection');
      const examples = cases.map(scenario => ({ scenario,
        expectedRows: scenario.expected.map(({ step, facts }) => ({ step, state: 'KNOWN', facts })),
      }));
      for (const [index, { scenario, expectedRows }] of examples.entries()) {
        if (checkCollectionRows(view, declaration, scenario, expectedRows) !== 'PASS')
          throw new PreparationError('CASE_EXPECTATIONS_INVALID', `/cases/${index}/collectionExpected`);
      }
      const { groupBy, limit, order } = view.collection;
      if (groupBy !== null && !cases.some(({ collectionExpected }) => collectionExpected.groups.length > 1)
          || limit !== null && !cases.some(({ collectionExpected }) => collectionExpected.belowCutoff > 0))
        throw new PreparationError('CASE_COVERAGE_UNAVAILABLE', '/view/collection');
      for (const [index, key] of order.entries()) {
        const reversed = { ...key, direction: key.direction === 'asc' ? 'desc' : 'asc' };
        const changed = { ...view, collection: { ...view.collection, order: order.with(index, reversed) } };
        if (!examples.some(({ scenario, expectedRows }) => checkCollectionRows(changed, declaration, scenario, expectedRows) === 'FAIL'))
          throw new PreparationError('CASE_COVERAGE_UNAVAILABLE', `/view/collection/order/${index}`);
      }
    }
  }
  for (const [index, { actions, expected }] of cases.entries()) {
    for (const [step, action] of actions.entries()) {
      const hooks = isolation?.operations.find(({ id }) => id === action.operation)?.entrypoints;
      const evaluation = evaluated.find(({ entrypoint }) => hooks?.includes(entrypoint));
      if (!evaluation) continue;
      const at = `/cases/${index}/expected/${step}/facts`, { entrypoint, fields } = evaluation;
      const facts = expected[step]?.facts;
      if (hooks.length !== 1 || !facts || !Object.keys(facts).every(name => Object.hasOwn(fields, name))
        || !Object.entries(fields).every(([name, declaration]) => declaration.optional || Object.hasOwn(facts, name)))
        throw new PreparationError('EVALUATION_OUTPUT_REQUIRED', at);
      covered.add(entrypoint);
      if (entrypoint === view?.entrypoint) {
        const section = facts[view.sectionField];
        if (section !== '' && !sections.has(section)) throw new PreparationError('INVALID_EVALUATION_VIEW', at);
        shown.add(section);
      }
    }
  }
  if (evaluated.some(({ entrypoint }) => !covered.has(entrypoint)))
    throw new PreparationError('CASE_COVERAGE_UNAVAILABLE', '/cases');
  if (view?.sections.some(({ id }) => !shown.has(id)))
    throw new PreparationError('CASE_COVERAGE_UNAVAILABLE', '/view/sections');
}

export function admitPublishedMiniApp(programs, artifacts, resolveDefinition, useHostRegistry, admit = admissionModel, params) {
  const models = {}, hooks = {}, bindings = {};
  let configured = false;
  if (Object.keys(artifacts).length !== programs.length) throw new PreparationError('ARTIFACT_MISMATCH', '/programs');
  for (const [index, { model, entrypoint, source }] of programs.entries()) {
    const host = resolveDefinition(model, entrypoint);
    const bytes = artifacts[entrypoint];
    if (!host || host.pins.modelRef.digest !== model || host.pins.hook !== entrypoint || !(bytes instanceof Uint8Array))
      throw new PreparationError('ARTIFACT_MISMATCH', `/programs/${index}`);
    const { artifact, boundModel } = admit(bytes, host,
      useHostRegistry ? pins => resolveDefinition(pins.modelRef.digest, pins.hook) : undefined);
    if (artifact.sourceDigest !== canonicalSourceDigest(source))
      throw new PreparationError('ARTIFACT_MISMATCH', `/programs/${index}/source`);
    configured ||= artifact.format === 'keir-artifact/5' || artifact.format === 'keir-artifact/6';
    const artifactDigest = digest(bytes);
    bindings[entrypoint] = { artifact: bytes, host, hook: entrypoint };
    models[entrypoint] = boundModel;
    hooks[entrypoint] = artifactDigest;
  }
  if (configured !== (params !== undefined))
    throw new PreparationError('SETTINGS_INVALID', '/params');
  const manifestBytes = Buffer.from(json({ format: 'keir-mini-app/1', hooks }));
  const settings = configured ? structuredClone(params) : undefined;
  const prepared = configured ? prepareMiniApp(manifestBytes, artifacts, models, settings) : prepareMiniApp(manifestBytes, artifacts, models);
  const { bundleDigest, configDigest } = prepared;
  if (configured && (typeof configDigest !== 'string' || !/^sha256:[a-f0-9]{64}$/.test(configDigest)))
    throw new PreparationError('SETTINGS_INVALID', '/params');
  return { bundleDigest, manifestBytes, hooks, bindings, ...(configured && { configDigest, params: settings }) };
}
