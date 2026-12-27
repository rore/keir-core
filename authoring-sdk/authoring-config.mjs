// Thinking tokens count as output.
export const MAX_OUTPUT_TOKENS = 12288;

export const authoringChoices = Object.freeze([
  Object.freeze({ provider: 'openai', model: 'gpt-5.6-terra' }),
  Object.freeze({ provider: 'anthropic', model: 'claude-haiku-5-5' }),
]);

const unavailable = code => Object.freeze({ status: 'unavailable', code });

export function readAuthoringConfig(env = process.env) {
  const { KEIR_AI_PROVIDER: provider, KEIR_AI_MODEL: model, KEIR_AI_MAX_USD: oldCap } = env;
  // An older caller must explicitly move its cap to the host before dispatch.
  if (oldCap !== undefined && oldCap !== '') return unavailable('AI_CONFIG_INVALID');
  if (provider === undefined || provider === '') return unavailable('AI_NOT_CONFIGURED');
  if (!authoringChoices.some(choice => choice.provider === provider && choice.model === model)) return unavailable('AI_CONFIG_INVALID');
  const apiKey = env[`${provider.toUpperCase()}_API_KEY`];
  if (typeof apiKey !== 'string' || !apiKey || apiKey.length > 4096 || /[^\x21-\x7e]/.test(apiKey))
    return unavailable('AI_CREDENTIALS_MISSING');
  return Object.freeze(Object.defineProperty({ status: 'ready', provider, model }, 'apiKey', { value: apiKey }));
}
