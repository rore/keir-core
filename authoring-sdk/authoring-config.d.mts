type Choice =
  | { provider: 'openai'; model: 'gpt-5.6-terra' }
  | { provider: 'anthropic'; model: 'claude-haiku-5-5' };

export type ProviderConfig = ({ status: 'ready'; apiKey: string } & Choice)
  | { status: 'unavailable'; code: 'AI_NOT_CONFIGURED' | 'AI_CONFIG_INVALID' | 'AI_CREDENTIALS_MISSING' };
export const MAX_OUTPUT_TOKENS: 12288;
export const authoringChoices: readonly Readonly<Choice>[];
export function readAuthoringConfig(env?: Record<string, string | undefined>): Readonly<ProviderConfig>;
