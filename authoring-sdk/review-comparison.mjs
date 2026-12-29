import { json } from './identity-bytes.mjs';

const states = new Set(['SHOWN', 'HIDDEN', 'FAILED', 'UNPROCESSED']);
const validKeyPart = value => value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value);
const validSide = side => states.has(side?.state) && (side.state !== 'SHOWN'
  || typeof side.sectionId === 'string' && typeof side.reason === 'string'
    && Array.isArray(side.sortKey) && Array.from(side.sortKey).every(validKeyPart));

// The host pairs results from one authorized snapshot and supplies an explicit
// outcome for each side, including items it could not process. A shown side
// carries a sectionId, reason and the effective sort key, never a row index.
export function compareReviewRows(pairs) {
  const counts = { failed: 0, unprocessed: 0, newlyVisible: 0, newlyHidden: 0, moved: 0, reordered: 0, unchanged: 0 };
  const ids = new Set();
  const rows = pairs.map(({ id, live, draft }) => {
    if (typeof id !== 'string' || !id || ids.has(id) || !validSide(live) || !validSide(draft))
      throw new TypeError('Invalid paired review results.');
    ids.add(id);
    const bothShown = live.state === 'SHOWN' && draft.state === 'SHOWN';
    const reasonChanged = bothShown && live.reason !== draft.reason;
    const sortKeyChanged = bothShown && json(live.sortKey) !== json(draft.sortKey);
    let change = 'unchanged';
    if (live.state === 'FAILED' || draft.state === 'FAILED') change = 'failed';
    else if (live.state === 'UNPROCESSED' || draft.state === 'UNPROCESSED') change = 'unprocessed';
    else if (live.state !== draft.state) change = draft.state === 'SHOWN' ? 'newlyVisible' : 'newlyHidden';
    else if (bothShown && live.sectionId !== draft.sectionId) change = 'moved';
    else if (sortKeyChanged) change = 'reordered';
    counts[change]++;
    return { id, change, live, draft, reasonChanged, sortKeyChanged };
  });
  return { counts, rows };
}
