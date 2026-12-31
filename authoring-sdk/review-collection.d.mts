export type CollectionOrder = {
  field: string;
  direction: 'asc' | 'desc';
  missing: 'first' | 'last';
};
export type Collection = {
  groupBy: string | null;
  order: readonly CollectionOrder[];
  limit: number | null;
};
type Declarations = {
  collation: 'utf16-code-unit';
  groups: readonly string[];
  sort: Readonly<Record<string, 'text' | 'integer'>>;
  outputFields?: Readonly<Record<string, string>>;
  maxPerGroup: number;
};
type Group = { id: string; label: string };
type ReviewState = 'SHOWN' | 'HIDDEN' | 'FAILED' | 'UNPROCESSED';
type Row = { id: string } & ({ state: Exclude<ReviewState, 'SHOWN'> } | {
  state: 'SHOWN';
  sectionId: string;
  reason: string;
  group?: Group;
  keys?: Readonly<Record<string, string | number | null>>;
  output?: Readonly<Record<string, unknown>>;
});
export type ReviewCollection = {
  groupBy: string | null;
  definitive: boolean;
  scanned: number;
  hidden: number;
  failed: number;
  unprocessed: number;
  matched: number;
  displayed: number;
  belowCutoff: number;
  groups: (Group & { matched: number; displayed: number; shown: string[] })[];
  byId: Map<string, ReviewState | 'BELOW_CUTOFF'>;
  reasons: Map<string, string>;
};
export function validCollectionFields(fields: unknown): fields is Declarations;
export function validCollection(collection: unknown, declarations: Declarations, sections: readonly Group[]): collection is Collection;
export function projectReviewCollection(input: {
  rows: Iterable<Row>;
  sections: readonly Group[];
  collection: Collection;
  declarations: Declarations;
  complete: boolean;
}): ReviewCollection;

type Deadline = { readonly clock: { nowMs(): number }; readonly expiresAtMs: number };
type CollectionOutcome = Omit<Extract<Row, { state: 'SHOWN' }>, 'id'> | { state: Exclude<ReviewState, 'SHOWN'> };
export function evaluateReviewCollection<Record extends { id: string }>(input: {
  snapshot: { records: readonly Record[]; complete: boolean };
  maxRecords: number;
  sections: readonly Group[];
  collection: Collection;
  declarations: Declarations;
  authorize(): boolean | void | Promise<boolean | void>;
  assertCurrent(): boolean | void | Promise<boolean | void>;
  evaluate(record: Record, deadline: Deadline, signal?: AbortSignal): CollectionOutcome | Promise<CollectionOutcome>;
  deadline: Deadline;
  signal?: AbortSignal;
}): Promise<ReviewCollection>;
export type CollectionExpected = {
  groups: readonly { id: string; matched: number; shown: readonly string[] }[];
  hidden: number;
  belowCutoff: number;
};
type CollectionStatus = 'PASS' | 'FAIL' | 'INCONCLUSIVE';
type CollectionView = { collection: Collection; sections: readonly Group[]; sectionField: string };
export type CollectionDeclaration = {
  entrypoint: string; fields: Declarations; operation: string; visibleField: string; reasonField: string;
};
type CollectionAction = { id: string; operation: string; args: unknown };
export function checkCollectionExample(expected: CollectionExpected, observed: ReviewCollection): CollectionStatus;
export function collectionExampleFacts(
  view: CollectionView, declaration: Omit<CollectionDeclaration, 'entrypoint'>, actions: readonly CollectionAction[], rows: unknown,
): CollectionExpected | null;
export function checkCollectionRows(
  view: CollectionView,
  declaration: Omit<CollectionDeclaration, 'entrypoint'>,
  scenario: { actions: readonly CollectionAction[]; collectionExpected?: CollectionExpected },
  rows: unknown,
): CollectionStatus;
