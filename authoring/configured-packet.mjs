// Edition 5 adds an explicitly declared settings record to the existing wire.
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const size = text => new TextEncoder().encode(text).length;

export function configuredTool(legacy) {
  return (...args) => {
    const tool = legacy(...args);
    if (!args[1]?.some(entry => entry.format === 'keir-dcm/5')) return tool;
    const program = tool.parameters.properties.candidate.properties.programs.items;
    program.properties.params = {
      anyOf: [{
        type: 'object',
        properties: {
          type: { type: 'string', description: 'The exact settings record named by the published model.' },
          defaults: { type: 'string', description: 'JSON object text containing the initial settings values.' },
        },
        required: ['type', 'defaults'],
        additionalProperties: false,
      }, { type: 'null' }],
    };
    program.required.push('params');
    return tool;
  };
}

export function configuredCandidate(legacy) {
  return (args, isolation, entries = []) => {
    const wire = args?.candidate;
    if (!Array.isArray(wire?.programs)) return legacy(args, isolation);
    if (size(JSON.stringify(wire)) > 65536)
      return { problem: { path: '/candidate', expected: 'at most 65536 bytes' } };
    const settings = [];
    const programs = [];
    for (const [index, program] of wire.programs.entries()) {
      if (!object(program)) return legacy(args, isolation);
      const { params, ...rest } = program;
      const entry = entries.find(entry => entry.model?.digest === program.model);
      const path = `/candidate/programs/${index}/params`;
      const problem = expected => ({ problem: { path, expected } });
      if (entry?.format === 'keir-dcm/5') {
        if (!object(params) || Object.keys(params).length !== 2 || params.type !== entry.params
            || typeof params.defaults !== 'string' || !params.defaults.isWellFormed() || size(params.defaults) > 8192)
          return problem('the published settings record and its bounded initial values');
        let defaults;
        try { defaults = JSON.parse(params.defaults); } catch { /* Report the field below. */ }
        if (!object(defaults)) return problem('initial settings as one JSON object');
        settings[index] = { type: params.type, defaults };
      } else if (params !== undefined && params !== null) {
        return problem('null for a program without declared settings');
      }
      programs.push(rest);
    }
    const result = legacy({ ...args, candidate: { ...wire, programs } }, isolation);
    result.candidate?.programs.forEach((program, index) => {
      if (settings[index]) program.source = JSON.stringify({ ...JSON.parse(program.source), language: 'keir/4', params: settings[index] });
    });
    return result;
  };
}

export function configuredSemantics(legacy) {
  return (document, entries) => {
    const projected = entries.map(entry => {
      if (entry.format !== 'keir-dcm/5') return entry;
      const types = { ...entry.types };
      const settings = Object.fromEntries(Object.entries(types[entry.params].fields)
        .map(([name, field]) => [`params.${name}`, field]));
      const entrypoints = Object.fromEntries(Object.entries(entry.entrypoints).map(([name, hook]) => {
        const input = `.configured.${name}`;
        types[input] = { kind: 'record', fields: { ...types[hook.input].fields, ...settings } };
        return [name, { ...hook, input }];
      }));
      return { ...entry, types, entrypoints };
    });
    const described = legacy(document, projected);
    if (described.problem) return described;
    return { ...described, entries: described.entries.map(entry => {
      const original = entries.find(({ model }) => model.digest === entry.model.digest);
      const entrypoints = Object.fromEntries(Object.keys(entry.entrypoints).map(name => [name, original.entrypoints[name]]));
      return { ...entry, types: original.types, entrypoints };
    }) };
  };
}
