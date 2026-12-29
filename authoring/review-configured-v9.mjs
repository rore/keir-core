// Appended to the pinned review modules for configured shared preparation.
// Only a direct, total membership test on an admitted empty list has a proof.
export const configuredCopiesV9 = legacy => (programs, entries, semantics, names, params) => {
  const copies = legacy(programs, entries, semantics, names);
  if (!params || !Object.values(params).some(value => Array.isArray(value) && !value.length)) return copies;

  const equivalent = new Map(), remaining = new Map();
  for (const { kind, index } of copies) {
    if (kind === 'evaluation') remaining.set(index, (remaining.get(index) ?? 0) + 1);
  }
  return copies.filter(({ kind, index, program }) => {
    if (kind !== 'evaluation' || remaining.get(index) <= 1) return true;
    if (!equivalent.has(index)) equivalent.set(index, emptyMembershipCopies(programs[index], entries, params));
    if (!equivalent.get(index).has(JSON.stringify(JSON.parse(program.source)))) return true;
    remaining.set(index, remaining.get(index) - 1);
    return false;
  });
};

function emptyMembershipCopies(program, entries, params) {
  const replacements = new Set();
  const entry = entries.find(item => item.model.digest === program.model && Object.hasOwn(item.entrypoints, program.entrypoint));
  const hook = entry?.entrypoints[program.entrypoint];
  if (entry?.format !== 'keir-dcm/5' || hook.consumer.kind !== 'EVALUATION') return replacements;
  const source = JSON.parse(program.source);
  if (source.steps.some(step => !step.let)) return replacements;
  const input = entry.types[hook.input].fields, settings = entry.types[entry.params].fields;
  const membership = /^input\s*\.\s*([A-Za-z_]\w*)\s+in\s+params\s*\.\s*([A-Za-z_]\w*)$/u;
  const aliases = new Set();
  // The anchored membership and alias patterns below allow only parentheses
  // around the entire operand. The original expression has already compiled.
  const unwrap = text => {
    text = text.trim();
    while (text.startsWith('(') && text.endsWith(')')) text = text.slice(1, -1).trim();
    return text;
  };
  const isEmptyMembership = expression => {
    const match = membership.exec(unwrap(expression));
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
  const inspect = binding => {
    const { cel } = binding;
    if (typeof cel !== 'string') return;
    const parts = [];
    parse(cel, parts);
    for (const { from, to, neutral } of parts) {
      const operand = unwrap(cel.slice(from, to));
      const negated = operand.startsWith('!');
      if (neutral !== String(negated)) continue;
      const direct = unwrap(negated ? operand.slice(1) : operand);
      if (!aliases.has(direct) && !isEmptyMembership(direct)) continue;
      binding.cel = cel.slice(0, from) + neutral + cel.slice(to);
      replacements.add(JSON.stringify(source));
      binding.cel = cel;
    }
  };
  for (const step of source.steps) {
    inspect(step.let);
    if (typeof step.let.cel === 'string' && isEmptyMembership(step.let.cel)) aliases.add(step.id);
  }
  for (const binding of Object.values(source.return.record)) inspect(binding);
  return replacements;
}
