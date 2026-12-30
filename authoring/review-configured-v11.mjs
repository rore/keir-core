// Edition 11 admits either polarity of a typed membership in a resolved empty list.
export const configuredCopiesV11 = legacy => (programs, entries, semantics, names, params) => {
  const copies = legacy(programs, entries, semantics, names);
  if (!params || !Object.values(params).some(value => Array.isArray(value) && !value.length)) return copies;

  const equivalent = new Map(), remaining = new Map();
  for (const { kind, index } of copies) {
    if (kind === 'evaluation') remaining.set(index, (remaining.get(index) ?? 0) + 1);
  }
  return copies.filter(({ kind, index, program }) => {
    if (kind !== 'evaluation' || remaining.get(index) <= 1) return true;
    if (!equivalent.has(index)) equivalent.set(index, emptyMembershipCopiesV11(programs[index], entries, params));
    if (!equivalent.get(index).has(JSON.stringify(JSON.parse(program.source)))) return true;
    remaining.set(index, remaining.get(index) - 1);
    return false;
  });
};

function emptyMembershipCopiesV11(program, entries, params) {
  const replacements = new Set();
  const entry = entries.find(item => item.model.digest === program.model && Object.hasOwn(item.entrypoints, program.entrypoint));
  const hook = entry?.entrypoints[program.entrypoint];
  if (entry?.format !== 'keir-dcm/5' || hook.consumer.kind !== 'EVALUATION') return replacements;
  const source = JSON.parse(program.source);
  if (source.steps.some(step => !step.let)) return replacements;
  const input = entry.types[hook.input].fields, settings = entry.types[entry.params].fields;
  const membership = /^input\s*\.\s*([A-Za-z_]\w*)\s+in\s+params\s*\.\s*([A-Za-z_]\w*)$/u;
  const aliases = new Map();
  const unwrap = text => {
    text = text.trim();
    while (text.startsWith('(') && text.endsWith(')')) text = text.slice(1, -1).trim();
    return text;
  };
  const emptyMembership = expression => {
    const match = membership.exec(expression);
    if (!match) return false;
    const [, member, name] = match;
    if (!Object.hasOwn(input, member) || !Object.hasOwn(settings, name) || !Object.hasOwn(params, name)
        || !Array.isArray(params[name]) || params[name].length) return false;
    const field = input[member], setting = settings[name];
    const type = field.type ?? field, list = entry.types[setting.type ?? setting];
    const nominal = Object.hasOwn(entry.types, type) && entry.types[type];
    return !field.optional && !setting.optional && list?.kind === 'list' && Number.isSafeInteger(list.maxItems) && list.maxItems >= 0
      && list.element === type && (type === 'String' || nominal?.kind === 'nominal' && nominal.base === 'String');
  };
  const operand = text => {
    const expression = unwrap(text);
    const negated = expression.startsWith('!');
    return { direct: negated ? unwrap(expression.slice(1)) : expression, negated };
  };
  const inspect = binding => {
    const { cel } = binding;
    if (typeof cel !== 'string') return;
    const parts = [];
    parse(cel, parts);
    for (const { from, to, neutral } of parts) {
      const { direct, negated } = operand(cel.slice(from, to));
      const known = aliases.get(direct) ?? (emptyMembership(direct) ? false : undefined);
      if (known === undefined || neutral !== String(negated ? !known : known)) continue;
      binding.cel = cel.slice(0, from) + neutral + cel.slice(to);
      replacements.add(JSON.stringify(source));
      binding.cel = cel;
    }
  };
  for (const step of source.steps) {
    inspect(step.let);
    if (typeof step.let.cel !== 'string') continue;
    const { direct, negated } = operand(step.let.cel);
    if (emptyMembership(direct)) aliases.set(step.id, negated);
  }
  for (const binding of Object.values(source.return.record)) inspect(binding);
  return replacements;
}
