import type { DatabaseSync } from 'node:sqlite';
import type { EvaluationView, StudioAction, StudioSendOptions, StudioState } from './dist/studio/state.js';
import type { Collection, CollectionDeclaration, CollectionExpected } from './review-collection.mjs';

type ReviewedView = EvaluationView & { collection?: Collection };

type Awaitable<T> = T | Promise<T>;
type Authorize = () => Awaitable<boolean | void>;
type Session = { actor: string; sessionId: string; authorize: Authorize; signal?: AbortSignal };
export type ProviderUsage = { inputTokens: number; outputTokens: number };
export type Checkpoint =
  | { phase: 'ADMIT' }
  | { phase: 'DISPATCH'; kind: 'provider' | 'tool'; ordinal: number; callId?: string }
  | { phase: 'RESULT'; kind: 'provider' | 'tool'; ordinal: number; callId?: string;
      outcome: 'SUCCESS' | 'REJECTED' | 'UNKNOWN'; usage?: ProviderUsage };
type Saved = { status: 'SAVED_UNCHECKED'; revisionId: string; draftVersion: number; evidenceId: null; passed: null; eligible: null };
export type Snapshot = { version: number; operationId: string; request: string; phase?: Checkpoint | Saved | 'COMPLETE' };
export type Store = {
  read(): Awaitable<Snapshot | null>;
  receipt(id: string): Awaitable<{ request: string; phase?: Snapshot['phase'] } | null | undefined>;
  append(next: Snapshot, verify: () => Awaitable<void>): Awaitable<boolean>;
};
export function sqliteStore(db: DatabaseSync): Store;
export type WordingEdit = { hook: string; returnField: string; expectedField: string };
export type Command = { version: number; operationId: string; text?: string } &
  ({ action: 'send' } & Omit<StudioSendOptions, 'edit'> & { edit?: NonNullable<StudioSendOptions['edit']> & { wording?: WordingEdit } }
    | { action: Exclude<StudioAction, 'send'> }
    | { action: 'revise-settings'; text?: never; source: { kind: 'live' | 'draft'; id: string }; params: Record<string, unknown>;
      expectations: readonly { caseId: string; expected: readonly { step: string; facts: Record<string, unknown> }[];
        collectionExpected?: CollectionExpected }[] });
export type ProviderRequest = {
  input?: string;
  instructions: string;
  tools: readonly { name: string; description: string; parameters: object }[];
  signal: AbortSignal;
  continuation?: unknown;
  toolResult?: { id: string; output: string };
};
export type Provider = {
  preflight?(request: ProviderRequest): void;
  complete(request: ProviderRequest): Promise<{
    text: string;
    calls: { id: string; name: string; arguments: object }[];
    usage: ProviderUsage;
    continuation?: unknown;
  }>;
};
type Bindings = { manifestBytes: Buffer; artifacts: Record<string, Buffer>; params?: Record<string, unknown> };
type Trace = { invocations: { step: string; entrypoint: string; configDigest?: string;
  nested?: { from: string; writeStep: string } }[]; rows: object[] };
export type Host = {
  id: string;
  discover(): { snapshot: string; status: string; entries: object[] };
  semantics(): object;
  isolation(): { initial: object; operations: (object & {
    nestedInvocation?: { version: 1; from: string; capability: string; to: string };
  })[]; collection?: CollectionDeclaration };
  resolveDefinition(key: { model: string; entrypoint: string }): { dcmBytes: Buffer; pins: object; definitionId: string } | undefined;
  validatePlan?(plan: { programs: object[]; cases: object[]; view?: ReviewedView }): void;
  observeCase(input: Bindings & { actor: string; target: string; initial: unknown; actions: object[]; caseDigest: string; signal?: AbortSignal }):
    Promise<Trace & { caseDigest: string; bundleDigest: string }>;
  validateTrace?(trace: Trace & { actions: object[] }): void;
};
export type FixedHost = Omit<Host, 'discover' | 'resolveDefinition' | 'semantics' | 'isolation'> & {
  models: readonly Uint8Array[];
  semantics: ReturnType<Host['semantics']>;
  isolation: ReturnType<Host['isolation']>;
  discover?: never;
  resolveDefinition?: never;
};
export function createAuthoring(options: { host: Host | FixedHost; store: Store; provider: Provider;
  beforeDispatch?(input: { actor: string; target: string; operationId: string; ordinal: number; signal?: AbortSignal }): Awaitable<boolean | void>;
}): {
  read(session: Session): Promise<StudioState>;
  command(session: Session, input: Command): Promise<StudioState>;
  selected(): Promise<(Bindings & { revisionId: string; evidenceId: string; bundleDigest: string; configDigest?: string; view?: ReviewedView }) | null>;
};
