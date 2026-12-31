import { setImmediate as yieldToHost, setTimeout as delay } from 'node:timers/promises';

// A claim is a host-committed intent. Settlement must preserve its original key.
// This coordinator never retries an intent or creates a replacement target.
export async function runReviewedEffects({ deadline, maxTargets, intervalMs = 0, signal, authorize, claim, dispatch, settle }) {
  if (!Number.isSafeInteger(maxTargets) || maxTargets < 1 || maxTargets > 1000
      || !Number.isSafeInteger(intervalMs) || intervalMs < 0 || intervalMs > 1000
      || !Number.isSafeInteger(deadline?.expiresAtMs) || typeof deadline.clock?.nowMs !== 'function')
    throw new TypeError('Invalid reviewed run bounds.');

  let processed = 0;
  const stopped = () => {
    if (signal?.aborted) return 'CANCELLED';
    const now = deadline.clock.nowMs();
    if (!Number.isSafeInteger(now) || now < 0) throw new TypeError('Invalid reviewed run clock.');
    return now >= deadline.expiresAtMs ? 'EXPIRED' : null;
  };
  while (processed < maxTargets) {
    if (processed && intervalMs) await delay(intervalMs, undefined, { signal }).catch(error => {
      if (!signal?.aborted) throw error;
    });
    else await yieldToHost();
    let status = stopped();
    if (status) return { status, processed };
    if (await authorize() === false) return { status: 'DENIED', processed };
    status = stopped();
    if (status) return { status, processed };
    const intent = await claim({ deadline, signal });
    if (!intent) return { status: 'STOPPED', processed };
    status = stopped();
    if (status) {
      const settlement = await settle(intent, { classification: status, effects: [] });
      return { status: settlement === 'SETTLED' ? status : 'UNRESOLVED', processed };
    }

    let outcome;
    try { outcome = await dispatch(intent, { deadline, signal }); }
    catch { outcome = { classification: 'UNAVAILABLE', effects: [], uncertain: true }; }
    if (await settle(intent, outcome) !== 'SETTLED') return { status: 'UNRESOLVED', processed };
    processed++;
  }
  return { status: 'BOUND_REACHED', processed };
}
