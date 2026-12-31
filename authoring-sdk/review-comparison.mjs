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

// Collection positions are measured before pagination. Only records displayed
// on both sides in the same group participate in the order comparison.
export function compareReviewCollections(live, draft) {
  if (live.byId.size !== draft.byId.size || [...live.byId.keys()].some(id => !draft.byId.has(id)))
    throw new TypeError('Collection comparison requires one shared snapshot.');
  const placements = ({ groupBy, groups }) => new Map(groups.flatMap(group =>
    group.shown.map((id, index) => [id, { group: json([groupBy, group.id]), label: group.label, index }])));
  const before = placements(live), after = placements(draft);
  const sameGroup = id => before.has(id) && before.get(id).group === after.get(id)?.group;
  const reordered = new Set();
  for (const { shown } of live.groups) {
    const survivors = shown.filter(sameGroup);
    let latest = -1, earliest = Infinity;
    // An item moved relative to a survivor if it crossed a predecessor or
    // successor. This also catches the middle row of a reversed odd-length list.
    for (let i = 0; i < survivors.length; i++) {
      const left = survivors[i], right = survivors[survivors.length - i - 1];
      const leftIndex = after.get(left).index, rightIndex = after.get(right).index;
      if (leftIndex < latest) reordered.add(left);
      if (rightIndex > earliest) reordered.add(right);
      latest = Math.max(latest, leftIndex);
      earliest = Math.min(earliest, rightIndex);
    }
  }
  const counts = { failed: 0, unprocessed: 0, newlyVisible: 0, newlyHidden: 0, aboveCutoff: 0, belowCutoff: 0,
    newlyMatchedBelowCutoff: 0, noLongerMatches: 0, moved: 0, reordered: 0, unchanged: 0 };
  const rows = [...live.byId].map(([id, prior]) => {
    const next = draft.byId.get(id);
    let change = 'unchanged';
    if (prior === 'FAILED' || next === 'FAILED') change = 'failed';
    else if (prior === 'UNPROCESSED' || next === 'UNPROCESSED') change = 'unprocessed';
    else if (next === 'SHOWN' && prior !== 'SHOWN') change = prior === 'BELOW_CUTOFF' ? 'aboveCutoff' : 'newlyVisible';
    else if (prior === 'SHOWN' && next !== 'SHOWN') change = next === 'BELOW_CUTOFF' ? 'belowCutoff' : 'newlyHidden';
    else if (prior === 'HIDDEN' && next === 'BELOW_CUTOFF') change = 'newlyMatchedBelowCutoff';
    else if (prior === 'BELOW_CUTOFF' && next === 'HIDDEN') change = 'noLongerMatches';
    else if (before.has(id) && !sameGroup(id)) change = 'moved';
    else if (reordered.has(id)) change = 'reordered';
    counts[change]++;
    return { id, change, live: prior, draft: next,
      reasonChanged: prior === 'SHOWN' && next === 'SHOWN' && live.reasons.get(id) !== draft.reasons.get(id),
      groupLabelChanged: sameGroup(id) && before.get(id).label !== after.get(id).label };
  });
  return { definitive: live.definitive && draft.definitive, counts, rows };
}
