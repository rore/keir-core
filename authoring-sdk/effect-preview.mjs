import { setImmediate as yieldToHost } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';

const states = ['CHANGE', 'UNCHANGED', 'EXCLUDED', 'INVALID', 'FAILED', 'UNPROCESSED'];
const eligibleStates = new Set(['CHANGE', 'UNCHANGED', 'EXCLUDED']);
const validId = id => typeof id === 'string' && id.length > 0 && id.isWellFormed() && Buffer.byteLength(id) <= 256;

// The trusted host supplies an authorized bounded snapshot and a simulation
// adapter. It owns the stored plan and rechecks it before any real dispatch.
export async function previewEffects({ snapshot, kind, maxRecords, deadline, signal, authorize, assertCurrent, simulate }) {
  if (!['MANUAL', 'HYPOTHETICAL_IMPORT'].includes(kind) || typeof snapshot?.complete !== 'boolean'
      || typeof snapshot.sampled !== 'boolean' || !Number.isSafeInteger(snapshot.total)
      || !Number.isSafeInteger(maxRecords) || maxRecords < 1 || maxRecords > 1000
      || !Array.isArray(snapshot.records) || snapshot.records.length > maxRecords
      || !Number.isSafeInteger(deadline?.expiresAtMs) || typeof deadline.clock?.nowMs !== 'function')
    throw new TypeError('Invalid effect preview bounds.');

  const { total, sampled, complete } = snapshot;
  const records = snapshot.records.map(record => structuredClone(record));
  async function checkAuthority() {
    if (await authorize() === false) throw new Error('Preview access is unavailable.');
  }
  await checkAuthority();
  const targets = new Map();
  for (const record of records) {
    if (!validId(record?.id) || targets.has(record.id) && !isDeepStrictEqual(targets.get(record.id), record))
      throw new TypeError('Invalid or conflicting preview target.');
    targets.set(record.id, record);
  }
  if (total < targets.size || complete && !sampled && total !== targets.size)
    throw new TypeError('Preview coverage does not match the snapshot.');

  const rows = [];
  const stop = () => {
    if (signal?.aborted) return 'CANCELLED';
    const now = deadline.clock.nowMs();
    if (!Number.isSafeInteger(now) || now < 0) throw new TypeError('Invalid preview clock.');
    return now >= deadline.expiresAtMs ? 'EXPIRED' : undefined;
  };
  let stopped;
  for (const [id, record] of targets) {
    if (rows.length % 16 === 0) await yieldToHost();
    await checkAuthority();
    stopped ??= stop();
    if (stopped) {
      rows.push({ id, state: 'UNPROCESSED' });
      continue;
    }
    let row;
    try { row = structuredClone(await simulate(record, { kind, deadline, signal })); }
    catch { row = { state: 'FAILED' }; }
    await checkAuthority();
    stopped ??= stop();
    if (stopped) rows.push({ id, state: 'UNPROCESSED' });
    else if (!row || !states.includes(row.state)
        || row.state === 'CHANGE' && (row.before === undefined || row.after === undefined || row.operation == null
          || isDeepStrictEqual(row.before, row.after))
        || row.state === 'UNCHANGED' && (row.before === undefined || row.after === undefined || !isDeepStrictEqual(row.before, row.after)))
      rows.push({ id, state: 'FAILED' });
    else rows.push({ ...row, id });
  }
  if (await assertCurrent() === false) throw new Error('Preview snapshot is no longer current.');
  await checkAuthority();
  stopped ??= stop();
  const counts = Object.fromEntries(states.map(state => [state, 0]));
  counts.UNPROCESSED = total - rows.length;
  for (const { state } of rows) counts[state]++;
  const definitive = complete && !sampled && !stopped && counts.UNPROCESSED === 0 && counts.FAILED === 0;
  return {
    kind, total, sampled, definitive, ...(stopped && { stopped }), rows, counts,
    confirmable: kind === 'MANUAL' && definitive && counts.CHANGE > 0 && rows.every(({ state }) => eligibleStates.has(state)),
  };
}
