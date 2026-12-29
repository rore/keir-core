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
