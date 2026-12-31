import { validCollection, validCollectionFields } from '../authoring-sdk/collection-fields.mjs';
import { need, object, Problem, record, size } from './shared.mjs';

const id = value => typeof value === 'string' && /^[A-Za-z][A-Za-z0-9.]{0,99}$/.test(value);
const text = value => typeof value === 'string' && value.isWellFormed() && value.trim().length > 0;

const string = (description, pattern) => ({ type: 'string', description, ...(pattern && { pattern }) });
const list = (items, description) => ({ type: 'array', items, description });

// A closed editing form for Keir source. Named maps become lists of rows, so a provider can enforce every object.
const binding = { description: 'One Keir binding.', anyOf: [
  object({ cel: string("A CEL expression. Put text values in single quotes, such as input.kind == 'new'.") }),
  object({ literal: { type: ['string', 'boolean'], description: 'A plain String, enum member or Boolean.' } }),
  object({ literal: string('The canonical value text.'), type: string('A declared nominal type, Integer or Decimal.') }),
] };
const bindings = description => list(object({ name: string('The declared name.'), value: binding }), description);
const step = { anyOf: [
  object({ id: string('The step ID.'), let: binding }),
  object({
    id: string('The step ID.'),
    call: string('The capability ID.'),
    args: bindings('The supplied agent-bound arguments. Leave out every optional argument that is not needed.'),
    when: { type: ['string', 'null'], description: 'The ID of an earlier Boolean let step, or null for an unconditional call.' },
    onError: list(object({ code: string('A declared error code.'), record: bindings('Every required output field.') }),
      'Handlers for declared business rejections. Empty when none are needed.'),
  }),
] };

const scalars = ['string', 'number', 'integer', 'boolean', 'null'];
const keywords = ['type', 'enum', 'const', 'items', 'properties', 'required', 'additionalProperties', 'title', 'description', 'default', 'examples',
  '$comment', 'format', 'pattern', 'minLength', 'maxLength', 'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum', 'multipleOf',
  'minItems', 'maxItems', 'uniqueItems', 'minProperties', 'maxProperties'];
const typeOf = value => value === null ? 'null' : typeof value;

// Restates a declared case schema in the closed subset a provider can enforce, or returns null when it cannot.
// An optional field becomes a nullable one, and read() drops it again. The host still validates the full schema.
// `anyOf` is supported for one case: an object that is either empty or complete.
const closedEmpty = value => record(value) && value.type === 'object' && value.additionalProperties === false
  && Object.keys(value.properties ?? {}).length === 0;
function enforced(schema) {
  if (record(schema) && Array.isArray(schema.anyOf)) {
    const { anyOf, description, ...rest } = schema, filled = anyOf.find(value => !closedEmpty(value)), part = enforced(filled);
    if (Object.keys(rest).length || anyOf.length !== 2 || !anyOf.some(closedEmpty) || filled?.type !== 'object' || !part) return null;
    return { schema: { anyOf: [{ type: 'null', description: 'An empty object: no field applies.' }, part.schema],
      ...(typeof description === 'string' && { description }) }, read: value => value === null ? {} : part.read(value) };
  }
  if (!record(schema) || Object.keys(schema).some(key => !keywords.includes(key))) return null;
  const same = value => value, described = typeof schema.description === 'string' ? { description: schema.description } : {};
  const values = Object.hasOwn(schema, 'const') ? [schema.const] : schema.enum;
  if (values !== undefined) {
    if (!Array.isArray(values) || !values.length || !values.every(value => scalars.includes(typeOf(value)))) return null;
    const types = [...new Set(values.map(typeOf))];
    return { schema: { type: types.length === 1 ? types[0] : types, enum: values, ...described }, read: same };
  }
  const types = [schema.type].flat();
  if (types.every(type => scalars.includes(type))) return { schema: { type: schema.type, ...described }, read: same };
  if (schema.type === 'array') {
    const item = enforced(schema.items);
    return item && { schema: { type: 'array', items: item.schema, ...described }, read: value => Array.isArray(value) ? value.map(item.read) : value };
  }
  if (schema.type !== 'object' || schema.additionalProperties !== false || !record(schema.properties)) return null;
  const parts = Object.entries(schema.properties).map(([name, value]) => [name, enforced(value), schema.required?.includes(name) === true]);
  if (parts.some(([, part]) => !part)) return null;
  const closed = { ...object(Object.fromEntries(parts.map(([name, part, required]) => [name, required ? part.schema
      : { anyOf: [{ type: 'null', description: 'Leave this field out.' }, part.schema] }]))), ...described };
  // An object without required fields can be empty, so offer that as one choice.
  const empty = parts.length > 0 && parts.every(([, , required]) => !required);
  return {
    schema: empty ? { anyOf: [{ type: 'null', description: 'An empty object: no field applies.' }, closed] } : closed,
    read: value => empty && value === null ? {} : !record(value) ? value : Object.fromEntries(Object.entries(value)
      .filter(([name, item]) => item !== null || !parts.some(part => part[0] === name && !part[2]))
      .map(([name, item]) => [name, parts.find(part => part[0] === name)?.[1].read(item) ?? item])),
  };
}
const field = (schema, name) => enforced(schema) ?? { schema: string(`JSON object text matching the declared ${name} schema, such as {}.`), text: true };
const declared = isolation => ({
  initial: field(isolation?.initial, 'initial'),
  operations: (Array.isArray(isolation?.operations) ? isolation.operations : []).map(operation => ({
    id: operation?.id, args: field(operation?.input, 'input'), facts: field(operation?.observation, 'observation') })),
});

// Offers exactly the published values, so nobody has to copy a long digest. Without a catalog the field stays free text.
const published = (values, description) => {
  const choices = [...new Set(values.filter(text))].sort();
  return { type: 'string', description, ...(choices.length && { enum: choices }) };
};

const evaluates = hook => hook?.consumer?.kind === 'EVALUATION';

// ---- Views. An evaluation can place each record in a section. A collection also groups, orders and limits the records.
const plain = { type: 'string' };
const viewSchema = object({
  entrypoint: string('The evaluation entrypoint that supplies the sections.'),
  sectionField: string('The declared String output field that identifies a section.'),
  sections: list(object({ id: string('A stable section ID.'), label: string('Its plain-text label.') }), 'Sections in presentation order.'),
});
const count = { type: 'integer', minimum: 0, maximum: 64 };
const collectionExpected = object({
  groups: { type: 'array', maxItems: 64, items: object({
    id: plain, matched: count,
    shown: { type: 'array', maxItems: 64, items: plain, description: 'Exact action IDs in display order, after the limit.' },
  }), description: 'Expected group results in display order. Include empty fixed sections.' },
  hidden: count,
  belowCutoff: count,
});
function collectionView({ entrypoint, fields }) {
  const sortFields = Object.keys(fields.sort);
  const collection = object({
    groupBy: fields.groups.length ? { anyOf: [{ type: 'string', enum: fields.groups }, { type: 'null' }] } : { type: 'null' },
    order: { type: 'array', maxItems: sortFields.length ? 3 : 0,
      description: 'Order within each group. Distinct fields only. Missing placement is independent of direction.',
      items: object({
        field: { type: 'string', ...(sortFields.length && { enum: sortFields }) },
        direction: { type: 'string', enum: ['asc', 'desc'] },
        missing: { type: 'string', enum: ['first', 'last'] },
      }) },
    limit: { anyOf: [{ type: 'integer', minimum: 1, maximum: fields.maxPerGroup }, { type: 'null' }],
      description: 'Maximum displayed records per group, or null. All matching records are ordered before applying the limit.' },
  });
  return object({ ...viewSchema.properties, entrypoint: { type: 'string', enum: [entrypoint] }, collection });
}

// ---- Links between programs. `relationship` is an index in the host's relationship list.
const occurrence = object({ hook: plain, step: { type: ['string', 'null'] } });
const linkSchema = object({ relationship: { type: 'integer' }, from: occurrence, to: occurrence, example: plain });
const dependencySchema = object({ outcome: { type: 'integer' }, hooks: { type: 'array', items: plain },
  mode: { type: 'string', enum: ['independent', 'linked'] }, links: { type: 'array', items: linkSchema } });

const settingsSchema = { anyOf: [object({
  type: string('The exact settings record named by the published model.'),
  defaults: string('JSON object text containing the initial settings values.'),
}), { type: 'null' }] };

// The host passes the isolation declaration of the current scope, so each case can use only its operations, arguments and facts.
// It also passes the current catalog entries, so each program can name only a published model and entrypoint,
// and the current snapshot and base, so neither has to be copied. Fields for views, settings and links appear only when
// an offered entry can use them.
export function prepareCandidateTool(isolation, entries = [], { snapshot, base } = {}) {
  const { initial, operations } = declared(isolation), label = '^[A-Za-z][A-Za-z0-9.]*$';
  const hooks = entries.flatMap(entry => Object.entries(entry?.entrypoints ?? {}));
  const evaluation = hooks.some(([, hook]) => evaluates(hook)), { collection } = isolation ?? {};
  const grouped = hooks.some(([name, hook]) => name === collection?.entrypoint && evaluates(hook)) && validCollectionFields(collection.fields);
  const row = (operation, args, facts) => object({
    id: string('An ID unique in this case.', label), operation, args,
    facts: { ...facts, description: 'Expected result for this example from the requested behavior.' },
  });
  const example = {
    id: string('A unique ID.', label),
    initial: initial.schema,
    actions: list(operations.length ? { anyOf: operations.map(({ id, args, facts }) =>
      row({ type: 'string', enum: [id] }, args.schema, facts.schema)) }
      : row(string('A declared operation ID.'), field(null, 'input').schema, field(null, 'observation').schema), 'Ordered actions.'),
  };
  return { name: 'prepare_candidate',
    description: 'Prepare a supported request with its material constraints, declared programs and independent examples. This does not save anything.',
    parameters: object({ candidate: object({
      snapshot: published([snapshot], 'The current catalog snapshot, copied exactly.'),
      base: published([base], 'The current base, copied exactly.'),
      agreement: object({
        outcomes: list(string('One intended outcome in plain language.'), 'At least one.'),
        exclusions: list(string('One exclusion or limit the person requested or accepted, in plain language.'), 'Empty when there are none.'),
        ...(hooks.length > 1 && { dependencies: list(dependencySchema,
          'For multiple programs, one record for each outcome, using its 1-based number. Use [] for one program.') }),
      }),
      programs: list(object({
        model: published(entries.map(entry => entry?.model?.digest), 'The digest of the published model that declares this entrypoint.'),
        entrypoint: published(hooks.map(([name]) => name), 'The declared entrypoint ID.'),
        domain: object({ id: string('The domain ID of that model.'), version: string('The domain version of that model.') }),
        name: string('A short source label.', '^[a-z][a-z0-9-]*$'),
        steps: list(step, evaluation
          ? 'One to eight ordered steps. For a constant evaluation, bind a Boolean literal true and use it for a Boolean result.'
          : 'One to eight ordered Keir steps.'),
        return: bindings('The Keir return record: every required output field of the entrypoint.'),
        ...(entries.some(entry => entry?.params !== undefined) && { params: settingsSchema }),
      }), 'One program per used entrypoint. The language and model fingerprint are added for you.'),
      cases: list(grouped ? { anyOf: [object(example), object({ ...example, collectionExpected })] } : object(example),
        'Independent examples, including a match and a close miss.'),
      ...(evaluation && { view: { anyOf: [viewSchema, { type: 'null' }, ...(grouped ? [collectionView(collection)] : [])] } }),
    }) }),
  };
}

function fields(value, names, path) {
  need(record(value), path, `an object with ${names.join(', ')}`);
  for (const name of names) need(Object.hasOwn(value, name), `${path}/${name}`, 'a required field');
  need(Object.keys(value).length === names.length, path, `only the fields ${names.join(', ')}`);
}
function items(value, min, max, path, read) {
  need(Array.isArray(value) && value.length >= min && value.length <= max, path, `a list of ${min} to ${max} items`);
  return value.map((item, index) => read(item, `${path}/${index}`));
}
const words = (value, path) => { need(text(value), path, 'nonempty text'); return value; };
const identifier = (value, path) => { need(id(value), path, 'a letter followed by up to 99 letters, digits or dots'); return value; };
function unique(values, key, path) {
  need(new Set(values.map(value => value[key])).size === values.length, path, `a different ${key} for each item`);
}
function jsonObject(value, path) {
  let parsed;
  try {
    parsed = JSON.parse(value, (_, item) => {
      if (typeof item === 'number' && !Number.isFinite(item)) throw new SyntaxError('Non-finite value');
      return item;
    });
  } catch { /* Reported as the same problem as a non-object. */ }
  need(typeof value === 'string' && value.isWellFormed() && record(parsed), path, 'the text of one JSON object');
  return parsed;
}

function readBinding(value, path) {
  need(record(value), path, 'one binding');
  if (Object.hasOwn(value, 'cel')) {
    fields(value, ['cel'], path);
    return { cel: words(value.cel, `${path}/cel`) };
  }
  const typed = Object.hasOwn(value, 'type');
  fields(value, typed ? ['literal', 'type'] : ['literal'], path);
  need(typeof value.literal === 'string' && value.literal.isWellFormed() || !typed && typeof value.literal === 'boolean',
    `${path}/literal`, typed ? 'text' : 'text or a Boolean');
  return { literal: value.literal, ...(typed && { type: words(value.type, `${path}/type`) }) };
}
function readRows(value, max, path, key, read) {
  const rows = items(value, 0, max, path, (row, at) => {
    fields(row, key, at);
    return [words(row[key[0]], `${at}/${key[0]}`), read(row[key[1]], `${at}/${key[1]}`)];
  });
  need(new Set(rows.map(([name]) => name)).size === rows.length, path, `a different ${key[0]} for each item`);
  return Object.fromEntries(rows);
}
const readBindings = (value, path) => readRows(value, 16, path, ['name', 'value'], readBinding);
function readStep(value, path) {
  need(record(value), path, 'one let or call step');
  if (Object.hasOwn(value, 'let')) {
    fields(value, ['id', 'let'], path);
    return { id: words(value.id, `${path}/id`), let: readBinding(value.let, `${path}/let`) };
  }
  fields(value, ['id', 'call', 'args', 'when', 'onError'], path);
  const handlers = readRows(value.onError, 16, `${path}/onError`, ['code', 'record'], (rows, at) => ({ record: readBindings(rows, at) }));
  return { id: words(value.id, `${path}/id`), call: words(value.call, `${path}/call`), args: readBindings(value.args, `${path}/args`),
    ...(value.when !== null && { when: words(value.when, `${path}/when`) }),
    ...(Object.keys(handlers).length > 0 && { onError: handlers }) };
}
function readSettings(value, entry, path) {
  if (entry?.params === undefined) {
    need(value === undefined || value === null, path, 'null for a program without declared settings');
    return undefined;
  }
  need(record(value) && Object.keys(value).length === 2 && value.type === entry.params
    && typeof value.defaults === 'string' && size(value.defaults) <= 8192, path, 'the published settings record and its bounded initial values');
  return { type: value.type, defaults: jsonObject(value.defaults, path) };
}
// The compiler still checks this source against the language and the trusted model.
function readProgram(wire, path, entries) {
  const { params, ...known } = wire ?? {}, value = record(wire) ? known : wire;
  fields(value, ['model', 'entrypoint', 'domain', 'name', 'steps', 'return'], path);
  need(typeof value.model === 'string' && /^sha256:[a-f0-9]{64}$/.test(value.model), `${path}/model`, 'a published model digest');
  fields(value.domain, ['id', 'version'], `${path}/domain`);
  const { model } = value, entrypoint = identifier(value.entrypoint, `${path}/entrypoint`);
  const settings = readSettings(params, entries.find(entry => entry.model?.digest === model), `${path}/params`);
  return { model, entrypoint, source: JSON.stringify({ language: 'keir/5',
    domain: { id: words(value.domain.id, `${path}/domain/id`), version: words(value.domain.version, `${path}/domain/version`), fingerprint: model },
    entrypoint, name: words(value.name, `${path}/name`), steps: items(value.steps, 1, 8, `${path}/steps`, readStep),
    return: { record: readBindings(value.return, `${path}/return`) }, ...(settings && { params: settings }) }) };
}

function readDeclared(value, declaration, path) {
  if (declaration.text) return jsonObject(value, path);
  const result = declaration.read(value);
  need(record(result), path, 'an object with the declared fields');
  return result;
}
function readCase(value, path, { initial, operations }) {
  fields(value, ['id', 'initial', 'actions'], path);
  const rows = items(value.actions, 1, 64, `${path}/actions`, (row, at) => {
    fields(row, ['id', 'operation', 'args', 'facts'], at);
    const operation = operations.find(({ id }) => id === row.operation);
    need(operation, `${at}/operation`, 'a declared operation ID');
    const facts = readDeclared(row.facts, operation.facts, `${at}/facts`);
    need(Object.keys(facts).length > 0, `${at}/facts`, 'at least one expected fact');
    return { id: identifier(row.id, `${at}/id`), operation: row.operation, args: readDeclared(row.args, operation.args, `${at}/args`), facts };
  });
  unique(rows, 'id', `${path}/actions`);
  const result = { id: identifier(value.id, `${path}/id`), initial: readDeclared(value.initial, initial, `${path}/initial`),
    actions: rows.map(({ facts, ...action }) => action), expected: rows.map(({ id: step, facts }) => ({ step, facts })) };
  need(size(JSON.stringify(result)) <= 32000, path, 'at most 32000 bytes');
  return result;
}
function readCollectionCase(wire, path, declarations, view) {
  const { collectionExpected, ...value } = wire ?? {};
  const result = readCase(value, path, declarations);
  need(validExpected(collectionExpected, result.actions, view), `${path}/collectionExpected`, 'independent group membership, order and counts');
  return { ...result, collectionExpected: structuredClone(collectionExpected) };
}

const exact = (value, schema) => record(value) && Object.keys(value).length === schema.required.length
  && schema.required.every(name => Object.hasOwn(value, name));
const bounded = (value, bytes) => text(value) && value.trim() === value && size(value) <= bytes;
export const validView = view => exact(view, viewSchema)
  && typeof view.entrypoint === 'string' && /^[A-Za-z][A-Za-z0-9.]{0,99}$/.test(view.entrypoint)
  && typeof view.sectionField === 'string' && /^[A-Za-z][A-Za-z0-9]{0,63}$/.test(view.sectionField)
  && Array.isArray(view.sections) && view.sections.length >= 1 && view.sections.length <= 16
  && view.sections.every(section => exact(section, viewSchema.properties.sections.items)
    && bounded(section.id, 64) && bounded(section.label, 120))
  && new Set(view.sections.map(({ id }) => id)).size === view.sections.length;

function readView(value, isolation, entries) {
  if (value === undefined || value === null) return undefined;
  const { collection, ...ordinary } = record(value) ? value : {}, { entrypoint, fields: offered } = isolation?.collection ?? {};
  need(!record(value) || !Object.hasOwn(value, 'collection') || ordinary.entrypoint === entrypoint
    && entries.some(entry => evaluates(entry.entrypoints?.[entrypoint])) && validCollection(collection, offered, ordinary.sections),
  '/candidate/view/collection', 'a collection using the declared fields and bounds');
  need(validView(ordinary), '/candidate/view', 'null or a valid ordered section definition');
  return structuredClone(value);
}

// The expected groups must account for every action of the example exactly once.
function validExpected(expected, actions, { collection, sections }) {
  if (!exact(expected, collectionExpected) || !Array.isArray(expected.groups) || expected.groups.length > 64
      || ![expected.hidden, expected.belowCutoff].every(value => Number.isInteger(value) && value >= 0 && value <= actions.length))
    return false;
  const fixed = collection.groupBy === null;
  if (fixed && expected.groups.length !== sections.length) return false;
  const groupIds = new Set(), unused = new Set(actions.map(({ id }) => id));
  let matched = 0;
  for (const [index, group] of expected.groups.entries()) {
    if (!exact(group, collectionExpected.properties.groups.items)
        || typeof group.id !== 'string' || !group.id.length || !group.id.isWellFormed() || size(group.id) > 256
        || groupIds.has(group.id) || fixed && group.id !== sections[index].id
        || !Number.isInteger(group.matched) || group.matched < (fixed ? 0 : 1) || group.matched > actions.length
        || !Array.isArray(group.shown) || group.shown.length !== Math.min(group.matched, collection.limit ?? group.matched)
        || !Array.from(group.shown).every(id => unused.delete(id))) return false;
    groupIds.add(group.id);
    matched += group.matched;
  }
  return matched + expected.hidden === actions.length && unused.size === expected.hidden + expected.belowCutoff;
}

// Checks the form of each outcome's links. Whether a link holds is checked against the programs, the host's facts and the examples.
function readDependencies(value, { outcomes }, programs, cases) {
  const path = '/agreement/dependencies', valid = (ok, at) => need(ok, at, 'the hooks and links of each outcome, in order');
  if (programs.length === 1) {
    valid(value === undefined || Array.isArray(value) && !value.length, path);
    return undefined;
  }
  valid(Array.isArray(value) && value.length === outcomes.length, path);
  const hooks = new Set(programs.map(program => program.entrypoint)), covered = new Set();
  for (const [index, row] of value.entries()) {
    const at = `${path}/${index}`;
    valid(exact(row, dependencySchema) && row.outcome === index + 1 && Array.isArray(row.hooks) && row.hooks.length
      && row.hooks.length === new Set(row.hooks).size && row.hooks.every(hook => hooks.has(hook))
      && ['independent', 'linked'].includes(row.mode) && Array.isArray(row.links) && row.links.length <= 8
      && (row.mode === 'linked') === (row.links.length > 0), at);
    row.hooks.forEach(hook => covered.add(hook));
    for (const [number, link] of row.links.entries())
      valid(exact(link, linkSchema) && Number.isInteger(link.relationship) && link.relationship >= 0 && link.relationship < 64
        && cases.some(example => example.id === link.example)
        && [link.from, link.to].every(end => exact(end, occurrence) && row.hooks.includes(end.hook)
          && (end.step === null || typeof end.step === 'string'))
        && link.from.hook !== link.to.hook, `${at}/links/${number}`);
    if (row.mode !== 'linked') continue;
    const connected = new Set(row.hooks.slice(0, 1));
    for (let pass = 1; pass < row.hooks.length; pass++) for (const { from, to } of row.links)
      if (connected.has(from.hook) || connected.has(to.hook)) { connected.add(from.hook); connected.add(to.hook); }
    valid(connected.size === row.hooks.length, at);
  }
  valid(covered.size === hooks.size, path);
  return value;
}

// Checks the wire shape, writes each Keir source and splits every case into its actions and ordered expectations. Returns {candidate} or {problem: {path, expected}}.
// The path never contains authored values. The host resolves snapshot, base and model authority,
// and validates the typed facts and operations against those declarations.
export function readCandidate(args, isolation, entries = []) {
  try {
    fields(args, ['candidate'], '');
    need(record(args.candidate), '/candidate', 'an object with snapshot, base, agreement, programs, cases');
    need(size(JSON.stringify(args.candidate)) <= 65536, '/candidate', 'at most 65536 bytes');
    const { view: wireView, ...candidate } = args.candidate;
    fields(candidate, ['snapshot', 'base', 'agreement', 'programs', 'cases'], '/candidate');
    for (const name of ['snapshot', 'base'])
      need(text(candidate[name]) && size(candidate[name]) <= 256, `/candidate/${name}`, 'the exact current value');
    need(record(candidate.agreement), '/candidate/agreement', 'an object with outcomes, exclusions');
    const { dependencies: links, ...agreed } = candidate.agreement;
    fields(agreed, ['outcomes', 'exclusions'], '/candidate/agreement');
    const agreement = { outcomes: items(agreed.outcomes, 1, 16, '/candidate/agreement/outcomes', words),
      exclusions: items(agreed.exclusions, 0, 16, '/candidate/agreement/exclusions', words) };
    const programs = items(candidate.programs, 1, 8, '/candidate/programs', (program, at) => readProgram(program, at, entries));
    unique(programs, 'entrypoint', '/candidate/programs');
    const view = readView(wireView, isolation, entries), declarations = declared(isolation);
    const cases = items(candidate.cases, 1, 16, '/candidate/cases', (scenario, at) => (view?.collection ? readCollectionCase : readCase)(scenario, at, declarations, view));
    unique(cases, 'id', '/candidate/cases');
    const dependencies = readDependencies(links, agreement, programs, cases);
    return { candidate: { snapshot: candidate.snapshot, base: candidate.base, agreement: { ...agreement, ...(dependencies && { dependencies }) },
      programs, cases, ...(view && { view }) } };
  } catch (error) {
    if (!(error instanceof Problem)) throw error;
    return { problem: { path: error.path || '/', expected: error.message } };
  }
}

const sorted = value => JSON.stringify(value, (_, item) => record(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : 1)) : item);

// Whether a correction changes only the reported place. The path is one that readCandidate reported, or a host path such as
// /programs/0/source/steps/1/let or /cases/0/actions/0/args/title. Preserve all existing operations and expected results.
// /cases is append-only. Only replacesOnly can authorize replacing a conflicting saved example.
export function correctsOnly(path, before, after) {
  const [, section, index, rest] = /^(?:\/candidate)?\/(programs|cases)(?:\/(\d{1,2})(?:\/(.+))?)?$/.exec(path) ?? [];
  const first = structuredClone(before?.candidate), second = structuredClone(after?.candidate);
  if (!section || !Array.isArray(first?.[section]) || !Array.isArray(second?.[section])) return false;
  if (index === undefined) {
    if (section !== 'cases' || second.cases.length <= first.cases.length) return false;
    second.cases.length = first.cases.length;
    return sorted(first) === sorted(second);
  }
  if (!rest || !record(first[section][index]) || !record(second[section][index])) return false;
  if (section === 'cases' && !/^(?:id$|(?:initial|actions\/\d+\/args)(?:\/|$))/.test(rest)) return false;
  // The wire represents a result record as a list of named rows.
  const names = rest.replace(/^source\//, '').replace(/^return\/record(?=\/|$)/, 'return').split('/');
  if (/^(?:source|steps(?:\/\d+)?(?:\/onError(?:\/[^/]+)?)?)$/.test(names.join('/'))) return false;
  // A diagnostic for a whole record identifies a binding only when there is exactly one.
  if (section === 'programs' && /^(?:return|steps\/\d+\/(?:args|onError\/[^/]+\/record))$/.test(names.join('/'))) {
    const rows = item => names.reduce((value, key) => value?.[key], item);
    const a = rows(first.programs[index]), b = rows(second.programs[index]);
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== 1 || b.length !== 1 || !a[0]?.name || a[0].name !== b[0]?.name) return false;
  }
  const row = (list, name) => /^\d+$/.test(name) ? Number(name) : list.findIndex(item => item?.name === name || item?.code === name);
  // Source paths name an argument directly. The corresponding wire row wraps its binding in `value`.
  const source = section === 'programs' && rest.startsWith('source/');
  const clear = (one, two, [name, ...more]) => {
    const list = Array.isArray(one);
    if (list ? !Array.isArray(two) : !record(one) || !record(two)) return;
    const [at, to] = list ? [row(one, name), row(two, name)] : [name, name];
    if (more.length) {
      if (!Object.hasOwn(one, at) || !Object.hasOwn(two, to)) return;
      if (source && list && one[at]?.name === name) more.unshift('value');
      return clear(one[at], two[to], more);
    }
    if (!list) { delete one[at]; delete two[to]; }
    else if (at < 0 && to >= 0) two.splice(to, 1); // The reported row was missing.
    else if (at === to && at >= 0) one[at] = two[to] = null;
  };
  clear(first[section][index], second[section][index], names);
  return sorted(first) === sorted(second);
}

// Whether a correction replaces only the named examples, each under its own ID and in its own place.
// For examples of a saved version that no longer fit the request. The programs and every other example stay as they are.
export function replacesOnly(ids, before, after) {
  const first = structuredClone(before?.candidate), second = structuredClone(after?.candidate);
  if (!Array.isArray(first?.cases) || !Array.isArray(second?.cases)) return false;
  for (const copy of [first, second]) copy.cases = copy.cases.map(item => ids.includes(item?.id) ? item.id : item);
  return sorted(first) === sorted(second);
}
