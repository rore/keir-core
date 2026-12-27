// Edition 5 is appended to the pinned base and evaluation modules. Only the
// source reader changes: the same parser, wording and checks see both records.
const readWithoutSettings = read;
read = function readWithSettings(program, entries) {
  const { model, entrypoint, source } = program;
  const entry = entries.find(item => item.model?.digest === model && Object.hasOwn(item.entrypoints ?? {}, entrypoint));
  if (entry?.format !== 'keir-dcm/5') return readWithoutSettings(program, entries);
  const event = entry.entrypoints[entrypoint];
  const document = typeof source === 'string' ? JSON.parse(source) : source;
  const scope = { values: {}, records: {
    input: { id: entrypoint, fields: entry.types[event.input].fields },
    params: { id: `${entrypoint}.params`, fields: entry.types[entry.params].fields },
  }, types: entry.types };
  const steps = [], uses = new Set([entrypoint]);
  const at = (path, work) => {
    try { return work(); }
    catch (error) { if (error instanceof Problem) throw new Problem(`${path}${error.path}`, error.message); throw error; }
  };
  const bind = binding => {
    const node = Object.hasOwn(binding, 'cel') ? resolve(parse(binding.cel), scope)
      : { value: binding.literal, ...(binding.type && { type: binding.type }) };
    fieldsUsed(node).forEach(name => uses.add(name));
    return node;
  };
  const bindings = (values, path) => Object.entries(values).map(([name, item]) => [name, at(`${path}/${name}`, () => bind(item))]);
  for (const [index, step] of document.steps.entries()) {
    const path = `/source/steps/${index}`;
    if (step.let) {
      scope.values[step.id] = at(path, () => bind(step.let));
      continue;
    }
    const operation = entry.capabilities?.[step.call];
    need(operation, `${path}/call`, 'an operation in the current catalog');
    uses.add(step.call);
    const args = bindings(step.args, `${path}/args`);
    steps.push({ index, id: step.call, operation, when: step.when ? scope.values[step.when] : { value: true }, args,
      handlers: Object.entries(step.onError ?? {}).map(([code, handler]) => ({ code, result: Object.fromEntries(bindings(handler.record, `${path}/onError/${code}`)) })) });
    scope.records[step.id] = { id: step.call, args: Object.fromEntries(args), fields: entry.types[operation.result].fields };
  }
  return { entry, event, entrypoint, scope, steps, uses, result: Object.fromEntries(bindings(document.return.record, '/source/return')) };
};
