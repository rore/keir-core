const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const exact = (value, keys) => record(value) && Object.keys(value).length === keys.length
  && keys.every(key => Object.hasOwn(value, key));
const id = value => typeof value === 'string' && /^[A-Za-z][A-Za-z0-9.]{0,99}$/.test(value);
const text = value => typeof value === 'string' && value.isWellFormed() && value.trim().length > 0;
const list = (value, min, max, valid) => Array.isArray(value) && value.length >= min
  && value.length <= max && value.every(valid);
const unique = (items, key) => new Set(items.map(item => item[key])).size === items.length;
const size = value => new TextEncoder().encode(value).length;

export const prepareCandidateTool = Object.freeze({
  name: 'prepare_candidate',
  description: 'Prepare a proposal from the agreed scope, declared programs and independent cases. Does not save or check it.',
  parameters: {
    type: 'object',
    properties: { candidate: { type: 'string', description:
      'JSON object with snapshot, base, agreement {outcomes: string[], exclusions: string[]}, '
      + 'programs [{model: published digest, entrypoint: declared ID, source: full Keir source text}], '
      + 'and cases [{id, initial: object, actions: [{id, operation: declared reference, args: object}], '
      + 'expected: [{step: action ID, facts: object}]}]. Use one expected row per action in the same order.' } },
    required: ['candidate'],
    additionalProperties: false,
  },
});

// Checks the wire shape. The host resolves snapshot, base and model authority,
// and validates the typed facts and operations against those declarations.
export function parseCandidate(args) {
  if (!exact(args, ['candidate']) || !text(args.candidate) || size(args.candidate) > 65536) return null;
  let candidate;
  try {
    candidate = JSON.parse(args.candidate, (_, value) => {
      if (typeof value === 'number' && !Number.isFinite(value)) throw new SyntaxError('Non-finite candidate value');
      return value;
    });
  } catch { return null; }
  if (!exact(candidate, ['snapshot', 'base', 'agreement', 'programs', 'cases'])) return null;
  const { snapshot, base, agreement, programs, cases } = candidate;
  if (![snapshot, base].every(value => text(value) && size(value) <= 256)
      || !exact(agreement, ['outcomes', 'exclusions'])
      || !list(agreement.outcomes, 1, 16, text) || !list(agreement.exclusions, 0, 16, text)
      || !list(programs, 1, 8, program => exact(program, ['model', 'entrypoint', 'source'])
        && typeof program.model === 'string' && /^sha256:[a-f0-9]{64}$/.test(program.model)
        && id(program.entrypoint) && text(program.source)) || !unique(programs, 'entrypoint')
      || !list(cases, 1, 16, validCase) || !unique(cases, 'id')) return null;
  return candidate;
}

function validCase(value) {
  if (!exact(value, ['id', 'initial', 'actions', 'expected']) || !id(value.id) || !record(value.initial)) return false;
  const { actions, expected } = value;
  return list(actions, 1, 64, action => exact(action, ['id', 'operation', 'args'])
    && id(action.id) && text(action.operation) && record(action.args)) && unique(actions, 'id')
    && list(expected, actions.length, actions.length, row => exact(row, ['step', 'facts'])
      && record(row.facts) && Object.keys(row.facts).length > 0)
    && expected.every((row, index) => row.step === actions[index].id)
    && size(JSON.stringify(value)) <= 32000;
}
