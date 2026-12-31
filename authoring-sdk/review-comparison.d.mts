import type { ReviewCollection } from './review-collection.mjs';

type SortValue = string | number | boolean | null;
type ReviewSide =
  | { state: 'SHOWN'; sectionId: string; reason: string; sortKey: readonly SortValue[] }
  | { state: 'HIDDEN' | 'FAILED' | 'UNPROCESSED' };
type Pair = { id: string; live: ReviewSide; draft: ReviewSide };
type Change = 'failed' | 'unprocessed' | 'newlyVisible' | 'newlyHidden' | 'moved' | 'reordered' | 'unchanged';

export function compareReviewRows(pairs: readonly Pair[]): {
  counts: Record<Change, number>;
  rows: (Pair & { change: Change; reasonChanged: boolean; sortKeyChanged: boolean })[];
};

type CollectionChange = Change | 'aboveCutoff' | 'belowCutoff' | 'newlyMatchedBelowCutoff' | 'noLongerMatches';
type CollectionState = 'SHOWN' | 'HIDDEN' | 'FAILED' | 'UNPROCESSED' | 'BELOW_CUTOFF';
/**
 * Compares one shared snapshot, assigning one primary change per record.
 * `newlyMatchedBelowCutoff` is HIDDEN to BELOW_CUTOFF; `noLongerMatches` is the reverse.
 * Neither transition changes displayed membership.
 */
export function compareReviewCollections(live: ReviewCollection, draft: ReviewCollection): {
  /** False if either projection is incomplete; rows and counts then serve as diagnostics only. */
  definitive: boolean;
  counts: Record<CollectionChange, number>;
  rows: { id: string; change: CollectionChange; live: CollectionState; draft: CollectionState;
    reasonChanged: boolean; groupLabelChanged: boolean }[];
};
