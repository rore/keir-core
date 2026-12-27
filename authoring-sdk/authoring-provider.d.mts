import type { Provider, ProviderRequest } from './index.js';
import type { ProviderConfig } from './authoring-config.mjs';

export class AuthoringError extends Error {
  constructor(code: string);
  readonly code: string;
}
export const PROVIDER_REPLY_CODES: readonly string[];
export function abortable<T>(promise: PromiseLike<T>, signal: AbortSignal, code?: string): Promise<T>;
export function providerDispatchFailure(error: unknown, request: ProviderRequest):
  { kind: 'LOCAL_BUSY' | 'TRANSPORT' } | { kind: 'HTTP'; status: number } | undefined;
export function createAuthoringProvider(config: ProviderConfig, options?: {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  maxBytes?: number;
  maxOutputTokens?: number;
  onUsage?(usage: Readonly<{ input_tokens: number; output_tokens: number; [field: string]: unknown }>): void;
}): Readonly<Provider & { provider: 'openai' | 'anthropic'; model: string; preflight: NonNullable<Provider['preflight']> }>;
