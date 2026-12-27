// Edition 4 adds the checked presentation of one evaluation to the existing case wire.
const object = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const text = description => ({ type: 'string', description });
const viewSchema = object({
  entrypoint: text('The evaluation entrypoint that supplies the sections.'),
  sectionField: text('The declared String output field that identifies a section.'),
  sections: { type: 'array', description: 'Sections in presentation order.',
    items: object({ id: text('A stable section ID.'), label: text('Its plain-text label.') }) },
});
const exact = (value, names) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
const bounded = (text, bytes) => typeof text === 'string' && text.isWellFormed() && text.trim() === text
  && text.length > 0 && new TextEncoder().encode(text).length <= bytes;

export function validView(view) {
  return exact(view, ['entrypoint', 'sectionField', 'sections'])
    && typeof view.entrypoint === 'string' && /^[A-Za-z][A-Za-z0-9.]{0,99}$/.test(view.entrypoint)
    && typeof view.sectionField === 'string' && /^[A-Za-z][A-Za-z0-9]{0,63}$/.test(view.sectionField)
    && Array.isArray(view.sections) && view.sections.length >= 1 && view.sections.length <= 16
    && view.sections.every(section => exact(section, ['id', 'label'])
      && bounded(section.id, 64) && bounded(section.label, 120))
    && new Set(view.sections.map(({ id }) => id)).size === view.sections.length;
}

export function evaluationTool(legacy) {
  return (...args) => {
    const tool = legacy(...args), schema = tool.parameters.properties.candidate;
    if (args[1]?.some(entry => Object.values(entry.entrypoints).some(hook => hook.consumer?.kind === 'EVALUATION'))) {
      schema.properties.view = { anyOf: [viewSchema, { type: 'null' }] };
      schema.required.push('view');
    }
    return tool;
  };
}

export function evaluationCandidate(legacy) {
  return (args, isolation) => {
    if (!args?.candidate || !Object.hasOwn(args.candidate, 'view')) return legacy(args, isolation);
    const { view, ...wire } = args.candidate;
    if (Object.keys(args).length !== 1 || view !== null && !validView(view)
      || new TextEncoder().encode(JSON.stringify(args.candidate)).length > 65536)
      return { problem: { path: '/candidate/view', expected: 'null or a valid ordered section definition' } };
    const result = legacy({ candidate: wire }, isolation);
    if (result.candidate && view !== null) result.candidate.view = structuredClone(view);
    return result;
  };
}

// Reuse the established field/wording checks. Evaluation exposes input and output
// field names to the reader; the actual catalog and its types are returned unchanged.
export function evaluationSemantics(legacy) {
  return (document, entries) => {
    const projected = entries.map(entry => {
      const types = { ...entry.types }, entrypoints = { ...entry.entrypoints };
      for (const [name, hook] of Object.entries(entrypoints)) {
        if (hook.consumer?.kind !== 'EVALUATION') continue;
        const output = types[hook.output].fields;
        const input = `.${name}`;
        types[input] = { kind: 'record', fields: { ...output, ...types[hook.input].fields } };
        entrypoints[name] = { ...hook, input };
      }
      return { ...entry, types, entrypoints };
    });
    const described = legacy(document, projected);
    if (described.problem) return described;
    return { ...described, entries: described.entries.map(entry => {
      const original = entries.find(({ model }) => model.digest === entry.model.digest);
      return { ...entry, types: original.types, entrypoints: Object.fromEntries(Object.keys(entry.entrypoints)
        .map(name => [name, original.entrypoints[name]])) };
    }) };
  };
}
