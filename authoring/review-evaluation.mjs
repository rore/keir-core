// Appended to the pinned edition-3 review module so both editions use the same
// expression parser, wording and independent-example runner.
export function reviewEvaluationPrograms(programs, entries, semantics, names) {
  const base = reviewPrograms(programs, entries, semantics, names);
  if (base.problem) return base;
  const words = wording(semantics, names);
  for (const [index, program] of programs.entries()) {
    const { entry, entrypoint, event, result, uses } = read(program, entries);
    if (event.consumer?.kind !== 'EVALUATION') continue;
    try {
      const fields = entry.types[event.output].fields;
      base.rules[index].returns = Object.keys(fields).sort().map(name => {
        const label = words.field(`${entrypoint}.${name}`).label, field = fields[name];
        if (!Object.hasOwn(result, name)) return { label, value: 'not set' };
        const value = result[name];
        return { label, value: (field.type ?? field) === 'Boolean' && !constant(value)
          ? `yes when ${flat(words.describe(value))}, otherwise no` : words.value(value) };
      });
      base.rules[index].notes = [...new Set([...uses].map(name => semantics.fields?.[name]?.means).filter(Boolean))];
    } catch (error) {
      if (!(error instanceof Problem)) throw error;
      return { problem: { path: `/programs/${index}/source/return`, expected: error.message } };
    }
  }
  return base;
}

export function alteredEvaluationPrograms(programs, entries, semantics, names) {
  const altered = alteredPrograms(programs, entries, semantics, names), words = wording(semantics, names);
  for (const [index, program] of programs.entries()) {
    const { entry, event, entrypoint, scope } = read(program, entries);
    if (event.consumer?.kind !== 'EVALUATION') continue;
    const original = JSON.parse(program.source), fields = entry.types[event.output].fields;
    const seen = new Set(altered.filter(copy => copy.index === index).map(copy => copy.program.source));
    const add = (what, change) => {
      const copy = structuredClone(original);
      change(copy);
      const source = JSON.stringify(copy);
      if (source === JSON.stringify(original) || seen.has(source)) return;
      seen.add(source);
      altered.push({ kind: 'evaluation', rule: semantics.events[entrypoint].label, what, index, program: { ...program, source } });
    };
    const changedExpression = (binding, from, to, replacement) => ({
      cel: binding.cel.slice(0, from) + replacement + binding.cel.slice(to),
    });
    const used = new Set();
    const dependencies = node => {
      if (node?.name) used.add(node.name);
      for (const value of Object.values(node ?? {})) {
        if (Array.isArray(value)) value.forEach(dependencies);
        else if (record(value)) dependencies(value);
      }
    };
    const conditions = (binding, put) => {
      if (!binding.cel) return;
      const parts = [], ends = [];
      dependencies(parse(binding.cel, parts, ends));
      for (const { from, to, neutral, node } of parts)
        add(flat(words.describe(resolve(node, scope))), copy => put(copy, changedExpression(binding, from, to, neutral)));
      // Two adjacent choices can both match. Lift the second test ahead of
      // the first while preserving both results and the original fallback.
      for (let at = 0; at + 2 < ends.length; at++) {
        const [first, second, fallback] = ends.slice(at, at + 3);
        const depth = first.path.length;
        if (!depth || second.path.length !== depth + 1 || fallback.path.length !== depth + 1
          || !same(first.path.slice(0, -1), second.path.slice(0, -2))
          || !same(second.path.slice(0, -1), fallback.path.slice(0, -1))
          || !same(not(first.path.at(-1)), second.path.at(-2))
          || !same(not(second.path.at(-1)), fallback.path.at(-1))) continue;
        // The normal ordered-section form uses named Boolean let bindings
        // for the two predicates. Reuse the source's exact expressions.
        const earlier = first.path.at(-1)?.name, later = second.path.at(-1)?.name;
        if (!earlier || !later || earlier === later) continue;
        const preceding = binding.cel.slice(0, first.from);
        const head = new RegExp(`\\b${earlier}\\s*\\?\\s*$`).exec(preceding);
        const otherwise = binding.cel.slice(first.to, second.from).trim();
        if (!head || !new RegExp(`^:\\s*${later}\\s*\\?$`).test(otherwise)
          || binding.cel.slice(second.to, fallback.from).trim() !== ':') continue;
        const [yes, next, last] = [first, second, fallback].map(({ from, to }) => binding.cel.slice(from, to));
        add(`Which result takes precedence: ${flat(words.describe(resolve({ name: earlier }, scope)))} or ${flat(words.describe(resolve({ name: later }, scope)))}`, copy =>
          put(copy, changedExpression(binding, head.index, fallback.to, `${later} ? ${next} : ${earlier} ? ${yes} : ${last}`)));
      }
    };
    for (const [name, binding] of Object.entries(original.return.record)) {
      const label = words.field(`${entrypoint}.${name}`).label;
      const put = (copy, next) => { copy.return.record[name] = next; };
      conditions(binding, put);
      const type = fields[name].type ?? fields[name];
      if (type === 'Boolean') {
        add(label, copy => put(copy, binding.cel ? { cel: `!(${binding.cel})` } : { literal: !binding.literal }));
      } else if (type === 'String') {
        // Change each text result independently. Use a short valid value, so
        // the copy remains within the compiler's String and expression budgets.
        const ends = [];
        if (binding.cel) parse(binding.cel, [], ends);
        else ends.push({ node: { value: binding.literal } });
        for (const { node, path = [], from, to } of ends) {
          if (resolve(all(path), scope).value === false) continue;
          const text = node.value === '' ? 'x' : '';
          add(label, copy => put(copy, binding.cel ? changedExpression(binding, from, to, JSON.stringify(text)) : { literal: text }));
        }
      } else if (entry.types[type]?.kind === 'enum') {
        const value = entry.types[type].values.find(value => value !== binding.literal);
        if (value !== undefined) add(label, copy => put(copy, { literal: value }));
      }
    }
    for (let at = original.steps.length - 1; at >= 0; at--) {
      const { id, let: binding } = original.steps[at];
      if (binding && used.has(id)) conditions(binding, (copy, next) => { copy.steps[at].let = next; });
    }
    need(altered.some(copy => copy.index === index && copy.kind === 'evaluation'),
      `/programs/${index}/source/return`, 'an evaluation result that can be checked independently');
  }
  return altered;
}

export async function verifyEvaluationExamples(prepared, altered, host) {
  const result = await verifyExamples(prepared, altered, {
    ...host,
    run: input => host.run({ ...input, ...(prepared.view && { view: prepared.view }) }),
  });
  if (result.status === 'PASSED' && result.gaps.some(gap => gap.kind === 'evaluation')) {
    return { ...result, status: result.gaps.some(gap => gap.kind === 'evaluation' && !gap.checked) ? 'UNAVAILABLE' : 'UNPROVED' };
  }
  return result;
}
