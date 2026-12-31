import { setImmediate as yieldToHost } from 'node:timers/promises';
import { isDeepStrictEqual, types } from 'node:util';

const exact = (value, fields) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
const compare = (left, right) => left < right ? -1 : left > right ? 1 : 0;
const text = value => typeof value === 'string' && value.length > 0 && value.isWellFormed();

export function validCollectionFields(fields) {
  const declared = ['collation', 'groups', 'sort', 'maxPerGroup'];
  const hasOutputs = Object.hasOwn(fields ?? {}, 'outputFields');
  return exact(fields, hasOutputs ? [...declared, 'outputFields'] : declared)
    && fields.collation === 'utf16-code-unit'
    && Array.isArray(fields.groups) && Array.from(fields.groups).every(text)
    && new Set(fields.groups).size === fields.groups.length
    && fields.sort !== null && typeof fields.sort === 'object' && !Array.isArray(fields.sort)
    && Object.entries(fields.sort).every(([field, type]) => text(field) && ['text', 'integer'].includes(type))
    && (!hasOutputs || fields.outputFields !== null && typeof fields.outputFields === 'object' && !Array.isArray(fields.outputFields)
      && Object.entries(fields.outputFields).every(([key, output]) => Object.hasOwn(fields.sort, key)
        && fields.sort[key] === 'integer' && text(output)))
    && Number.isSafeInteger(fields.maxPerGroup) && fields.maxPerGroup > 0;
}

export function validCollection(collection, declarations, sections) {
  if (!exact(collection, ['groupBy', 'order', 'limit'])) return false;
  if (!validCollectionFields(declarations)
      || !Array.isArray(sections) || sections.length < 1 || sections.length > 16
      || !Array.from(sections).every(section => text(section?.id) && text(section.label))
      || new Set(sections.map(section => section.id)).size !== sections.length) return false;
  const { groupBy, order, limit } = collection;
  return (groupBy === null || sections.length === 1 && text(groupBy) && declarations.groups.includes(groupBy))
    && (limit === null || Number.isSafeInteger(limit) && limit > 0 && limit <= declarations.maxPerGroup)
    && Array.isArray(order) && order.length <= 3
    && Array.from(order).every(key => exact(key, ['field', 'direction', 'missing'])
      && text(key.field) && Object.hasOwn(declarations.sort, key.field)
      && ['text', 'integer'].includes(declarations.sort[key.field])
      && ['asc', 'desc'].includes(key.direction) && ['first', 'last'].includes(key.missing))
    && new Set(order.map(key => key.field)).size === order.length;
}

export function validCollectionOutputs(view, declaration, model) {
  const { entrypoint, collection } = view;
  const { outputFields = {} } = declaration.fields;
  const output = model?.entrypoints?.[entrypoint]?.output;
  const fields = model?.types?.[output]?.fields ?? {};
  return collection.order.every(({ field }) => {
    if (!Object.hasOwn(outputFields, field)) return true;
    const name = outputFields[field];
    return model?.format === 'keir-dcm/6' && model.entrypoints[entrypoint]?.consumer?.kind === 'EVALUATION'
      && Object.hasOwn(fields, name) && (fields[name] === 'Integer' || fields[name]?.type === 'Integer' && fields[name].optional !== true);
  });
}

function checkedInteger(value) {
  if (typeof value !== 'string' || value.length > 20 || /^(?:0|-?[1-9][0-9]*)$/.exec(value)?.[0] !== value) return undefined;
  const decoded = BigInt(value);
  return BigInt.asIntN(64, decoded) === decoded ? decoded : undefined;
}

// The host authorizes and deduplicates one bounded snapshot before evaluation.
// Only the display projection and the reviewed order/limit run here.
export function projectReviewCollection({ rows, sections, collection, declarations, complete }) {
  if (!validCollection(collection, declarations, sections) || typeof complete !== 'boolean')
    throw new TypeError('Invalid review collection.');
  const { groupBy, order, limit } = collection;
  const groups = new Map();
  const byId = new Map();
  const reasons = new Map();
  if (groupBy === null) {
    for (const { id, label } of sections) groups.set(id, { id, label, rows: [] });
  }
  const validKey = (field, value) => declarations.sort[field] === 'text'
    ? typeof value === 'string' && value.isWellFormed() : Number.isSafeInteger(value);
  let hidden = 0, failed = 0, unprocessed = 0, matched = 0, displayed = 0;
  for (const row of rows) {
    if (!text(row.id) || byId.has(row.id)) throw new TypeError('Invalid or repeated review row ID.');
    byId.set(row.id, row.state);
    if (row.state === 'HIDDEN') { hidden++; continue; }
    if (row.state === 'FAILED') { failed++; continue; }
    if (row.state === 'UNPROCESSED') { unprocessed++; continue; }
    if (row.state !== 'SHOWN' || !text(row.reason)) throw new TypeError('Invalid review row.');
    const keys = [];
    let unavailable = false;
    for (const { field } of order) {
      if (Object.hasOwn(declarations.outputFields ?? {}, field)) {
        const output = declarations.outputFields[field];
        const value = Object.hasOwn(row.output ?? {}, output) ? checkedInteger(row.output[output]) : undefined;
        if (Object.hasOwn(row.keys ?? {}, field) || value === undefined) {
          unavailable = true;
          break;
        }
        keys.push(value);
      } else {
        if (!row.keys || !Object.hasOwn(row.keys, field)) throw new TypeError('Missing collection key.');
        const value = row.keys[field];
        if (value !== null && !validKey(field, value)) throw new TypeError('Invalid collection key.');
        keys.push(value);
      }
    }
    if (unavailable) {
      byId.set(row.id, 'FAILED');
      failed++;
      continue;
    }
    const id = groupBy === null ? row.sectionId : row.group?.id;
    if (groupBy !== null) {
      if (row.sectionId !== sections[0].id || !text(id) || !text(row.group.label))
        throw new TypeError('Missing or invalid collection group.');
      if (!groups.has(id)) groups.set(id, { id, label: row.group.label, rows: [] });
      else if (groups.get(id).label !== row.group.label) throw new TypeError('Conflicting collection labels.');
    }
    const group = groups.get(id);
    if (!group) throw new TypeError('Unknown review section.');
    reasons.set(row.id, row.reason);
    group.rows.push({ row, keys });
    matched++;
  }
  const ordered = [...groups.values()];
  if (groupBy !== null) ordered.sort((left, right) => compare(left.id, right.id));
  const results = ordered.map(group => {
    group.rows.sort((left, right) => {
      for (const [index, { direction, missing }] of order.entries()) {
        const a = left.keys[index], b = right.keys[index];
        if (a === b) continue;
        if (a === null || b === null) return (a === null) === (missing === 'first') ? -1 : 1;
        return direction === 'asc' ? compare(a, b) : compare(b, a);
      }
      return compare(left.row.id, right.row.id);
    });
    const shown = (limit === null ? group.rows : group.rows.slice(0, limit)).map(({ row }) => row.id);
    for (const { row } of group.rows.slice(shown.length)) byId.set(row.id, 'BELOW_CUTOFF');
    displayed += shown.length;
    return { id: group.id, label: group.label, matched: group.rows.length, displayed: shown.length, shown };
  });
  return { groupBy, definitive: complete && failed === 0 && unprocessed === 0,
    scanned: hidden + failed + matched, hidden, failed, unprocessed, matched, displayed,
    belowCutoff: matched - displayed, groups: results, byId, reasons };
}

function copyCollectionData(value) {
  const copy = structuredClone(value);
  const pending = [copy], visited = new Set();
  while (pending.length) {
    const item = pending.pop();
    if (item === null || typeof item !== 'object' || visited.has(item)) continue;
    visited.add(item);
    // Structured clone copies views, but their shared backing store remains live.
    const view = ArrayBuffer.isView(item);
    if (types.isSharedArrayBuffer(item) || (view && types.isSharedArrayBuffer(item.buffer))
        || item instanceof WebAssembly.Memory)
      throw new TypeError('Collection data cannot include shared memory.');
    if (view) continue;
    if (item instanceof Map) {
      for (const [key, entry] of item) pending.push(key, entry);
    } else if (item instanceof Set) {
      for (const entry of item) pending.push(entry);
    }
    for (const key of Object.getOwnPropertyNames(item)) pending.push(item[key]);
  }
  return copy;
}

// The caller supplies a bounded snapshot containing only authorized records.
// The final check must verify the same scope, native snapshot and revision pins.
export async function evaluateReviewCollection({ snapshot, sections, collection, declarations, maxRecords,
  authorize, assertCurrent, evaluate, deadline, signal }) {
  const { records: supplied, complete } = snapshot;
  const count = Array.isArray(supplied) ? supplied.length : -1;
  if (!Number.isSafeInteger(maxRecords) || maxRecords < 1 || !Number.isSafeInteger(count) || count < 0 || count > maxRecords)
    throw new TypeError('Collection snapshot exceeds its record bound.');
  const projection = copyCollectionData({ sections, collection, declarations, complete });
  if (!validCollection(projection.collection, projection.declarations, projection.sections) || typeof complete !== 'boolean')
    throw new TypeError('Invalid review collection.');
  const { clock, expiresAtMs } = deadline ?? {};
  if (!Number.isSafeInteger(expiresAtMs) || expiresAtMs < 0 || typeof clock?.nowMs !== 'function')
    throw new TypeError('Invalid collection deadline.');
  const readClock = clock.nowMs.bind(clock);
  let last = 0;
  let invalidClock = false;
  const nowMs = () => {
    if (invalidClock) throw new TypeError('Invalid collection clock.');
    try {
      const now = readClock();
      if (!Number.isSafeInteger(now) || now < last) throw new TypeError('Invalid collection clock.');
      last = now;
      return now;
    } catch (error) {
      invalidClock = true;
      throw error;
    }
  };
  const capturedDeadline = Object.freeze({ clock: Object.freeze({ nowMs }), expiresAtMs });
  const expired = () => nowMs() >= expiresAtMs;
  signal?.throwIfAborted();
  const records = new Map();
  for (let index = 0; index < count; index++) {
    const record = copyCollectionData(supplied[index]);
    const id = record?.id;
    if (!text(id) || records.has(id) && !isDeepStrictEqual(records.get(id), record))
      throw new TypeError('Invalid or conflicting collection record.');
    records.set(id, record);
  }
  if (supplied.length !== count) throw new TypeError('Collection snapshot changed during record bound capture.');
  nowMs();
  const checkAccess = async () => {
    signal?.throwIfAborted();
    if (await authorize() === false) throw new Error('Collection access is unavailable.');
    signal?.throwIfAborted();
  };
  await checkAccess();
  const rows = [];
  for (const [id, record] of records) {
    if (rows.length % 16 === 0) await yieldToHost();
    await checkAccess();
    signal?.throwIfAborted();
    if (expired()) rows.push({ id, state: 'UNPROCESSED' });
    else {
      const outcome = await evaluate(record, capturedDeadline, signal);
      rows.push({ ...(expired() ? { state: 'UNPROCESSED' } : copyCollectionData(outcome)), id });
    }
  }
  signal?.throwIfAborted();
  const result = projectReviewCollection({ rows, ...projection });
  if (await assertCurrent() === false) throw new Error('Collection snapshot is no longer current.');
  await checkAccess();
  signal?.throwIfAborted();
  if (expired()) result.definitive = false;
  return result;
}

// Expected membership is fixed before evaluation. Retain group order, exact
// displayed IDs and counts as distinct facts; a partial observation proves none.
export function checkCollectionExample(expected, observed) {
  if (!observed.definitive) return 'INCONCLUSIVE';
  return isDeepStrictEqual(expected, collectionFacts(observed)) ? 'PASS' : 'FAIL';
}

function collectionFacts(observed) {
  const { groups, hidden, belowCutoff } = observed;
  return {
    groups: groups.map(({ id, matched, shown }) => ({ id, matched, shown })), hidden, belowCutoff,
  };
}

// Grade the same projection against both proposal observations and stored rows.
// The action IDs identify synthetic records, not items in the host's live store.
export function collectionExampleFacts(view, declaration, actions, rows) {
  const { collection, sections } = view;
  const { fields, operation, visibleField, reasonField } = declaration;
  if (!Array.isArray(rows) || rows.length !== actions.length) return null;
  const projected = [];
  for (const [index, { id, operation: used, args }] of actions.entries()) {
    const row = rows[index];
    if (used !== operation || row?.step !== id || row.state !== 'KNOWN') return null;
    const visible = row.facts?.[visibleField];
    const sectionId = row.facts?.[view.sectionField];
    const reason = row.facts?.[reasonField];
    const { group, keys } = args?.collection ?? {};
    if (collection.order.some(({ field }) => Object.hasOwn(fields.outputFields ?? {}, field)
        && Object.hasOwn(keys ?? {}, field))) return null;
    if (visible === false && sectionId === '' && reason === '') {
      projected.push({ id, state: 'HIDDEN' });
    } else if (visible === true && text(sectionId) && text(reason)) {
      projected.push({ id, state: 'SHOWN', sectionId, reason, group, keys, output: row.facts });
    } else return null;
  }
  try {
    const result = projectReviewCollection({
      rows: projected, sections, collection, declarations: fields, complete: true,
    });
    return result.definitive ? collectionFacts(result) : null;
  } catch {
    return null;
  }
}

export function checkCollectionRows(view, declaration, { actions, collectionExpected }, rows) {
  const observed = collectionExampleFacts(view, declaration, actions, rows);
  if (!observed || !collectionExpected) return 'INCONCLUSIVE';
  return isDeepStrictEqual(collectionExpected, observed) ? 'PASS' : 'FAIL';
}
