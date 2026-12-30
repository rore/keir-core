import { setImmediate as yieldToHost, setTimeout as delay } from 'node:timers/promises';

// A claim is a host-committed intent. Settlement must preserve its original key.
// This coordinator never retries an intent or creates a replacement target.
export async function runReviewedEffects({ deadline, maxTargets, intervalMs = 0, signal, authorize, claim, dispatch, settle }) {
  if (!Number.isSafeInteger(maxTargets) || maxTargets < 1 || maxTargets > 1000
      || !Number.isSafeInteger(intervalMs) || intervalMs < 0 || intervalMs > 1000
      || !Number.isSafeInteger(deadline?.expiresAtMs) || typeof deadline.clock?.nowMs !== 'function')
    throw new TypeError('Invalid reviewed run bounds.');

  let processed = 0;
  while (processed < maxTargets) {
    if (processed && intervalMs) await delay(intervalMs, undefined, { signal }).catch(error => {
      if (!signal?.aborted) throw error;
    });
    else await yieldToHost();
    if (signal?.aborted) return { status: 'CANCELLED', processed };
    const now = deadline.clock.nowMs();
    if (!Number.isSafeInteger(now) || now < 0) throw new TypeError('Invalid reviewed run clock.');
    if (now >= deadline.expiresAtMs) return { status: 'EXPIRED', processed };
    await authorize();
    const intent = await claim({ deadline, signal });
    if (!intent) return { status: 'STOPPED', processed };

    let outcome;
    try { outcome = await dispatch(intent, { deadline, signal }); }
    catch { outcome = { classification: 'UNAVAILABLE', effects: [], uncertain: true }; }
    const status = await settle(intent, outcome);
    if (status !== 'SETTLED') return { status: 'UNRESOLVED', processed };
    processed++;
  }
  return { status: 'BOUND_REACHED', processed };
}
