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

// Every name a relationship may use: an event, an operation, or one of their input or result fields.
function published(entries) {
  const events = new Map(), operations = new Map(), names = new Set();
  const add = (id, type, types) => {
    names.add(id);
    for (const field of Object.keys(types?.[type]?.fields ?? {})) names.add(`${id}.${field}`);
  };
  for (const { entrypoints = {}, capabilities = {}, types } of entries) {
    for (const [id, event] of Object.entries(entrypoints)) { events.set(id, event); add(id, event.input, types); }
    for (const [id, operation] of Object.entries(capabilities)) {
      operations.set(id, operation.effect === 'WRITE' || operations.get(id) === true);
      add(id, operation.result, types);
    }
  }
  return { events, operations, names };
}

function validate(document, entries) {
  const { events, operations, names } = published(entries);
  closed(document, ['format', 'version', 'compatibleWith', 'incompatibleWith', 'domains', 'events', 'operations', 'relationships', 'limits'], '');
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
    texts(event, ['when', 'startedBy', 'input', 'result'], `/events/${id}`);
  }
  need(record(document.operations), '/operations', 'an object keyed by operation');
  for (const [id, operation] of Object.entries(document.operations)) {
    need(operations.has(id), `/operations/${id}`, 'a published operation');
    const write = operations.get(id), { outcomes, ...rest } = record(operation) ? operation : {};
    closed(operation, ['does', 'appliesTo', ...(write ? ['outcomes'] : [])], `/operations/${id}`);
    texts(rest, ['does', 'appliesTo'], `/operations/${id}`);
    if (write) texts(outcomes, OUTCOMES, `/operations/${id}/outcomes`);
  }
  for (const [index, relationship] of list(document.relationships, 64, '/relationships')) {
    const path = `/relationships/${index}`;
    texts(relationship, ['kind', 'from', 'to', 'fact', 'sameObject', 'condition', 'holds'], path);
    need(KINDS.includes(relationship.kind), `${path}/kind`, KINDS.join(' or '));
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
  const undescribed = { events: new Set(), operations: new Set() };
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
  return { semantics: document ?? null, entries: visible,
    undescribed: { events: [...undescribed.events].sort(), operations: [...undescribed.operations].sort() } };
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
