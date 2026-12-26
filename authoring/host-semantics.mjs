// Reads a host's semantics document: what the events and operations of its published models mean.
// The document explains. It grants nothing, and it never changes a model, an artifact or a running program.
const FORMAT = 'keir-host-semantics/1';
const OUTCOMES = ['CONFIRMED', 'NONE', 'UNKNOWN'];
const KINDS = ['visibility', 'causality'];
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);

class Problem extends Error {
  constructor(path, expected) { super(expected); this.path = path; }
}
const need = (valid, path, expected) => { if (!valid) throw new Problem(path, expected); };
function closed(value, names, path) {
  need(record(value), path, `an object with ${names.join(', ')}`);
  for (const name of names) need(Object.hasOwn(value, name), `${path}/${name}`, 'a required field');
  need(Object.keys(value).length === names.length, path, `only the fields ${names.join(', ')}`);
}
const words = (value, path) => need(typeof value === 'string' && value.isWellFormed() && value.trim().length > 0 && value.length <= 2000,
  path, 'plain text of at most 2000 characters');
function texts(value, names, path) {
  closed(value, names, path);
  for (const name of names) words(value[name], `${path}/${name}`);
}
function list(value, max, path) {
  need(Array.isArray(value) && value.length <= max, path, `a list of at most ${max} items`);
  return [...value.entries()];
}
const versions = (value, path) => {
  for (const [index, item] of list(value, 256, path))
    need(Number.isSafeInteger(item) && item >= 0, `${path}/${index}`, 'a semantic version, or 0 for work saved before versions were recorded');
};

// Every name a document may use: an event, an operation, or one of their fields. An event has its input fields and what
// comes with its decision. An operation has its result fields and the arguments a program supplies.
function published(entries) {
  const events = new Map(), operations = new Map(), names = new Set(), listFields = new Map();
  const field = (id, declaration, types) => {
    names.add(id);
    listFields.set(id, listFields.get(id) !== false && types?.[declaration.type ?? declaration]?.kind === 'list');
  };
  const add = (id, type, types) => {
    names.add(id);
    for (const [name, declaration] of Object.entries(types?.[type]?.fields ?? {})) field(`${id}.${name}`, declaration, types);
  };
  for (const { entrypoints = {}, capabilities = {}, types } of entries) {
    for (const [id, event] of Object.entries(entrypoints)) { events.set(id, event); add(id, event.input, types);
      // Of a result, a person sees only what comes with a decision.
      if (event.consumer?.kind === 'DECISION') { add(id, event.output, types); names.delete(`${id}.decision`); } }
    for (const [id, operation] of Object.entries(capabilities)) {
      operations.set(id, operation.effect === 'WRITE' || operations.get(id) === true);
      add(id, operation.result, types);
      for (const [name, parameter] of Object.entries(operation.parameters ?? {})) if (parameter.binding === 'agent') field(`${id}.${name}`, parameter, types);
    }
  }
  return { events, operations, names, listFields };
}

function validate(document, entries) {
  const { events, operations, names, listFields } = published(entries);
  closed(document, ['format', 'version', 'compatibleWith', 'incompatibleWith', 'domains', 'events', 'operations', 'fields', 'relationships', 'limits'], '');
  need(document.format === FORMAT, '/format', FORMAT);
  need(Number.isSafeInteger(document.version) && document.version > 0, '/version', 'a positive whole number');
  versions(document.compatibleWith, '/compatibleWith');
  versions(document.incompatibleWith, '/incompatibleWith');
  const named = [...document.compatibleWith, ...document.incompatibleWith];
  need(new Set(named).size === named.length && named.every(version => version < document.version), '/compatibleWith',
    'earlier versions, each listed once across compatibleWith and incompatibleWith');
  for (const [index, domain] of list(document.domains, 64, '/domains')) {
    texts(domain, ['id', 'version'], `/domains/${index}`);
    need(entries.some(entry => entry.domain?.id === domain.id && entry.domain.version === domain.version), `/domains/${index}`, 'a published domain and version');
  }
  need(record(document.events), '/events', 'an object keyed by event');
  for (const [id, event] of Object.entries(document.events)) {
    need(events.has(id), `/events/${id}`, 'a published event');
    texts(event, ['label', 'when', 'startedBy', 'input', 'result', 'failure'], `/events/${id}`);
  }
  need(record(document.operations), '/operations', 'an object keyed by operation');
  for (const [id, operation] of Object.entries(document.operations)) {
    need(operations.has(id), `/operations/${id}`, 'a published operation');
    const write = operations.get(id), { outcomes, ...rest } = record(operation) ? operation : {};
    closed(operation, ['label', 'does', 'appliesTo', ...(write ? ['outcomes'] : [])], `/operations/${id}`);
    texts(rest, ['label', 'does', 'appliesTo'], `/operations/${id}`);
    if (write) texts(outcomes, OUTCOMES, `/operations/${id}/outcomes`);
  }
  need(record(document.fields), '/fields', 'an object keyed by event or operation field');
  for (const [id, field] of Object.entries(document.fields)) {
    const path = `/fields/${id}`;
    need(id.includes('.') && names.has(id), path, 'a field of a published event or operation');
    closed(field, ['label', ...['means', 'values', 'contains'].filter(name => Object.hasOwn(field ?? {}, name))], path);
    words(field.label, `${path}/label`);
    if (Object.hasOwn(field, 'means')) words(field.means, `${path}/means`);
    if (Object.hasOwn(field, 'values')) {
      need(record(field.values) && Object.keys(field.values).length > 0, `${path}/values`, 'words for each value');
      texts(field.values, Object.keys(field.values), `${path}/values`);
    }
    if (Object.hasOwn(field, 'contains')) {
      need(listFields.get(id), `${path}/contains`, 'a list field in every model that declares it');
      texts(field.contains, ['true', 'false'], `${path}/contains`);
      for (const [key, phrase] of Object.entries(field.contains))
        need(phrase.split('{#item}').length === 2, `${path}/contains/${key}`, 'exactly one {#item}');
    }
  }
  for (const [index, entry] of list(document.relationships, 64, '/relationships')) {
    const path = `/relationships/${index}`, { during, readDuring, match, ...relationship } = record(entry) ? entry : {};
    if (during !== undefined) need(events.has(during), `${path}/during`, 'a published event');
    if (readDuring !== undefined) need(relationship.kind === 'visibility' && events.has(readDuring), `${path}/readDuring`, 'a published event that reads the change');
    if (match !== undefined) {
      need(record(match) && Object.keys(match).length > 0, `${path}/match`, 'arguments of from, each with the argument of to it must equal');
      const base = id => [...operations.keys()].find(operation => id === operation || id?.startsWith?.(`${operation}.`));
      for (const [from, to] of Object.entries(match)) need(names.has(`${base(relationship.from)}.${from}`) && names.has(`${base(relationship.to)}.${to}`), `${path}/match`, 'published arguments of both operations');
    }
    need(KINDS.includes(relationship.kind), `${path}/kind`, KINDS.join(' or '));
    texts(relationship, ['kind', 'from', 'to', 'fact', 'sameObject', 'condition', 'holds', ...(relationship?.kind === 'visibility' ? ['otherwise'] : [])], path);
    for (const end of ['from', 'to']) need(names.has(relationship[end]), `${path}/${end}`, 'a published event or operation, or one of its fields');
  }
  for (const [index, limit] of list(document.limits, 64, '/limits')) words(limit, `/limits/${index}`);
}

// Returns {problem: {path, expected}} for a malformed document. Otherwise returns the catalog entries an assistant may use
// and the names left out because nobody described them. A host without a document has described nothing.
export function readHostSemantics(document, entries) {
  try {
    if (document != null) validate(document, entries);
  } catch (error) {
    if (!(error instanceof Problem)) throw error;
    return { problem: { path: error.path || '/', expected: error.message } };
  }
  const undescribed = { events: new Set(), operations: new Set(), fields: new Set() };
  const keep = (all, described, missing) => Object.fromEntries(Object.entries(all ?? {}).filter(([id]) => {
    if (described && Object.hasOwn(described, id)) return true;
    missing.add(id);
    return false;
  }));
  const visible = entries.map(entry => {
    const covered = document?.domains.some(({ id, version }) => id === entry.domain?.id && version === entry.domain.version);
    return { ...entry, entrypoints: keep(entry.entrypoints, covered && document.events, undescribed.events),
      capabilities: keep(entry.capabilities, covered && document.operations, undescribed.operations) };
  }).filter(entry => Object.keys(entry.entrypoints).length > 0);
  // Facts about something the assistant cannot use would only mislead it.
  const { events, operations, names } = published(visible), all = published(entries);
  for (const id of names) if (id.includes('.') && !events.has(id) && !operations.has(id) && !Object.hasOwn(document?.fields ?? {}, id)) undescribed.fields.add(id);
  const kept = id => !all.names.has(id) || names.has(id);
  const only = values => Object.fromEntries(Object.entries(values).filter(([id]) => kept(id)));
  // Removing an undescribed event cannot establish which event a shared operation meant.
  const scoped = (id, event) => {
    if (event) return events.has(event);
    const within = name => id === name || id.startsWith(`${name}.`);
    return new Set(entries.flatMap(entry => Object.keys(entry.entrypoints ?? {}).filter(name =>
      within(name) || Object.keys(entry.capabilities ?? {}).some(within)))).size === 1;
  };
  return { semantics: document ? { ...document, events: only(document.events), operations: only(document.operations), fields: only(document.fields),
    relationships: document.relationships.filter(({ kind, from, to, during, readDuring }) => kept(from) && kept(to)
      && (kind === 'visibility' ? scoped(from, during) && scoped(to, readDuring) : !during || events.has(during))) } : null, entries: visible,
    undescribed: Object.fromEntries(Object.entries(undescribed).map(([kind, ids]) => [kind, [...ids].sort()])) };
}

// The path of the first program that uses something the catalog leaves out, or null. Takes the candidate programs that readCandidate returns.
export function undescribedUse(programs, entries) {
  for (const [index, { model, entrypoint, source }] of programs.entries()) {
    const entry = entries.find(item => item.model?.digest === model && Object.hasOwn(item.entrypoints, entrypoint));
    if (!entry) return `/programs/${index}/entrypoint`;
    if (JSON.parse(source).steps.some(step => step.call !== undefined && !Object.hasOwn(entry.capabilities, step.call)))
      return `/programs/${index}/source/steps`;
  }
  return null;
}

// Compares the semantic version saved with a program to the current document. Only the host can declare an earlier version compatible.
export function compareSemantics(saved, document) {
  const version = saved ?? 0;
  if (version === document?.version) return 'SAME';
  if (document?.compatibleWith.includes(version)) return 'COMPATIBLE';
  return document?.incompatibleWith.includes(version) ? 'INCOMPATIBLE' : 'UNKNOWN';
}
