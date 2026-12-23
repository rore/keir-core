const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const id = value => typeof value === 'string' && /^[A-Za-z][A-Za-z0-9.]{0,99}$/.test(value);
const text = value => typeof value === 'string' && value.isWellFormed() && value.trim().length > 0;
const size = value => new TextEncoder().encode(value).length;

const string = (description, pattern) => ({ type: 'string', description, ...(pattern && { pattern }) });
const list = (items, description) => ({ type: 'array', items, description });
const object = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });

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

// The host passes the isolation declaration of the current scope, so each case can use only its operations, arguments and facts.
// It also passes the current catalog entries, so each program can name only a published model and entrypoint,
// and the current snapshot and base, so neither has to be copied.
export function prepareCandidateTool(isolation, entries = [], { snapshot, base } = {}) {
  const { initial, operations } = declared(isolation), label = '^[A-Za-z][A-Za-z0-9.]*$';
  const row = (operation, args, facts) => object({
    id: string('An ID unique in this case.', label), operation, args,
    facts: { ...facts, description: 'What the person agreed should be observed after this action.' },
  });
  return { name: 'prepare_candidate',
    description: 'Prepare a proposal from the agreed scope, declared programs and independent cases. Does not save or check it.',
    parameters: object({ candidate: object({
      snapshot: published([snapshot], 'The current catalog snapshot, copied exactly.'),
      base: published([base], 'The current base, copied exactly.'),
      agreement: object({
        outcomes: list(string('One agreed outcome in plain language.'), 'At least one.'),
        exclusions: list(string('One agreed exclusion or limit in plain language.'), 'Empty when there are none.'),
      }),
      programs: list(object({
        model: published(entries.map(entry => entry?.model?.digest), 'The digest of the published model that declares this entrypoint.'),
        entrypoint: published(entries.flatMap(entry => Object.keys(entry?.entrypoints ?? {})), 'The declared entrypoint ID.'),
        domain: object({ id: string('The domain ID of that model.'), version: string('The domain version of that model.') }),
        name: string('A short source label.', '^[a-z][a-z0-9-]*$'),
        steps: list(step, 'One to eight ordered Keir steps.'),
        return: bindings('The Keir return record: every required output field of the entrypoint.'),
      }), 'One program per used entrypoint. The language and model fingerprint are added for you.'),
      cases: list(object({
        id: string('A unique ID.', label),
        initial: initial.schema,
        actions: list(operations.length ? { anyOf: operations.map(({ id, args, facts }) =>
          row({ type: 'string', enum: [id] }, args.schema, facts.schema)) }
          : row(string('A declared operation ID.'), field(null, 'input').schema, field(null, 'observation').schema), 'Ordered actions.'),
      }), 'Independent examples, including a match and a close miss.'),
    }) }),
  };
}

class Problem extends Error {
  constructor(path, expected) { super(expected); this.path = path; }
}
const need = (valid, path, expected) => { if (!valid) throw new Problem(path, expected); };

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
// The compiler still checks this source against the language and the trusted model.
function readProgram(value, path) {
  fields(value, ['model', 'entrypoint', 'domain', 'name', 'steps', 'return'], path);
  need(typeof value.model === 'string' && /^sha256:[a-f0-9]{64}$/.test(value.model), `${path}/model`, 'a published model digest');
  fields(value.domain, ['id', 'version'], `${path}/domain`);
  const { model } = value, entrypoint = identifier(value.entrypoint, `${path}/entrypoint`);
  return { model, entrypoint, source: JSON.stringify({ language: 'keir/3',
    domain: { id: words(value.domain.id, `${path}/domain/id`), version: words(value.domain.version, `${path}/domain/version`), fingerprint: model },
    entrypoint, name: words(value.name, `${path}/name`), steps: items(value.steps, 1, 8, `${path}/steps`, readStep),
    return: { record: readBindings(value.return, `${path}/return`) } }) };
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

// Checks the wire shape, writes each Keir source and splits every case into its actions and ordered expectations. Returns {candidate} or {problem: {path, expected}}.
// The path never contains authored values. The host resolves snapshot, base and model authority,
// and validates the typed facts and operations against those declarations.
export function readCandidate(args, isolation) {
  try {
    fields(args, ['candidate'], '');
    const { candidate } = args;
    fields(candidate, ['snapshot', 'base', 'agreement', 'programs', 'cases'], '/candidate');
    need(size(JSON.stringify(candidate)) <= 65536, '/candidate', 'at most 65536 bytes');
    for (const name of ['snapshot', 'base'])
      need(text(candidate[name]) && size(candidate[name]) <= 256, `/candidate/${name}`, 'the exact current value');
    fields(candidate.agreement, ['outcomes', 'exclusions'], '/candidate/agreement');
    const agreement = { outcomes: items(candidate.agreement.outcomes, 1, 16, '/candidate/agreement/outcomes', words),
      exclusions: items(candidate.agreement.exclusions, 0, 16, '/candidate/agreement/exclusions', words) };
    const programs = items(candidate.programs, 1, 8, '/candidate/programs', readProgram);
    unique(programs, 'entrypoint', '/candidate/programs');
    const declarations = declared(isolation);
    const cases = items(candidate.cases, 1, 16, '/candidate/cases', (scenario, at) => readCase(scenario, at, declarations));
    unique(cases, 'id', '/candidate/cases');
    return { candidate: { snapshot: candidate.snapshot, base: candidate.base, agreement, programs, cases } };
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
