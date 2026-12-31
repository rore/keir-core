export const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export const size = value => new TextEncoder().encode(value).length;

// A closed object for a provider's tool schema, where every field is required.
export const object = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });

// What was wrong with an input, and where. The message says what was expected and never repeats authored values.
export class Problem extends Error {
  constructor(path, expected) { super(expected); this.path = path; }
}
export const need = (valid, path, expected) => { if (!valid) throw new Problem(path, expected); };
