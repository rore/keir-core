// Appended to the pinned edition-3 review module so both editions use the same
// expression parser, wording and independent-example runner.
function matchesChoiceTest(text, expected) {
  try { return same(parse(text), expected); }
  catch (error) { if (!(error instanceof Problem)) throw error; return false; }
}

function choiceTestBefore(source, end, expected) {
  const tokens = [], prefix = source.slice(0, end).trimEnd();
  TOKEN.lastIndex = 0;
  for (let match; (match = TOKEN.exec(prefix));) {
    tokens.push({ sign: match[4], from: TOKEN.lastIndex - match[0].trimStart().length });
  }
  while (tokens.at(-1)?.sign === '(') tokens.pop();
  if (tokens.at(-1)?.sign !== '?') return;
  const question = tokens.pop().from;
  let depth = 0, index = tokens.length - 1;
  for (; index >= 0; index--) {
    const { sign } = tokens[index];
    if (sign === ')') depth++;
    else if (sign === '(' && depth) depth--;
    else if (!depth && ['(', '?', ':', ','].includes(sign)) break;
  }
  const from = tokens[index + 1]?.from;
  const text = prefix.slice(from, question).trimEnd();
  if (from !== undefined && matchesChoiceTest(text, expected)) return { from, to: question, text };
}

function requireOrderedChoices(tree, path, scope) {
  const namedChoice = node => node?.name && resolve(node, scope).if;
  // Visibility may wrap the ordered choices with an empty result when hidden.
  let choice = tree.no?.value === '' && (tree.yes?.if || namedChoice(tree.yes)) ? tree.yes : tree;
  while (choice.if) {
    need(!choice.yes.if && !namedChoice(choice.yes) && !namedChoice(choice.no),
      path, 'ordered choices in one expression: first ? "a" : second ? "b" : "c"');
    choice = choice.no;
  }
}

export function reviewEvaluationPrograms(programs, entries, semantics, names, view) {
  const base = reviewPrograms(programs, entries, semantics, names);
  if (base.problem) return base;
  try { alteredEvaluationPrograms(programs, entries, semantics); }
  catch (error) {
    if (!(error instanceof Problem)) throw error;
    return { problem: { path: error.path, expected: error.message } };
  }
  const words = wording(semantics, names);
  for (const [index, program] of programs.entries()) {
    const { entry, entrypoint, event, result, uses } = read(program, entries);
    if (event.consumer?.kind !== 'EVALUATION') continue;
    try {
      const fields = entry.types[event.output].fields;
      base.rules[index].returns = Object.keys(fields).sort().map(name => {
        const label = words.field(`${entrypoint}.${name}`).label, field = fields[name];
        if (!Object.hasOwn(result, name)) return { label, value: 'not set' };
        const describeValue = node => {
          if (node.if) return `if ${flat(words.describe(node.if))}, then (${describeValue(node.yes)}); otherwise (${describeValue(node.no)})`;
          const section = view?.entrypoint === entrypoint && view.sectionField === name
            && view.sections.find(({ id }) => id === node.value);
          return section ? `${section.label} (${quote(section.id)})` : words.value(node);
        };
        const value = result[name];
        return { label, value: (field.type ?? field) === 'Boolean' && !constant(value)
          ? `yes when ${flat(words.describe(value))}, otherwise no` : describeValue(value) };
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
    const conditions = (binding, put, path) => {
      if (!binding.cel) return;
      const parts = [], ends = [];
      const tree = parse(binding.cel, parts, ends);
      requireOrderedChoices(tree, path, scope);
      dependencies(tree);
      for (const { from, to, neutral, node } of parts)
        add(flat(words.describe(resolve(node, scope))), copy => put(copy, changedExpression(binding, from, to, neutral)));
      // Two adjacent choices can both match. Use the parser's branch paths
      // and exact source ranges, including for tests written inline.
      for (let at = 0; at + 2 < ends.length; at++) {
        const [first, second, fallback] = ends.slice(at, at + 3);
        const depth = first.path.length;
        if (!depth || second.path.length !== depth + 1 || fallback.path.length < depth + 1
          || !same(first.path.slice(0, -1), second.path.slice(0, -2))
          || !same(second.path.slice(0, -1), fallback.path.slice(0, depth))
          || !same(not(first.path.at(-1)), second.path.at(-2))
          || !same(not(second.path.at(-1)), fallback.path[depth])) continue;
        if (same(first.node, second.node)) continue;
        const head = choiceTestBefore(binding.cel, first.from, first.path.at(-1));
        const tail = choiceTestBefore(binding.cel, second.from, second.path.at(-1));
        need(head && tail, path, 'adjacent choices with a separate Boolean binding for each condition');
        const earlier = flat(words.describe(resolve(first.path.at(-1), scope)));
        const later = flat(words.describe(resolve(second.path.at(-1), scope)));
        // Check both sides of the later test under the earlier choice. The
        // later test may be phrased as either a match or a near miss.
        for (const test of [`!(${tail.text})`, `(${tail.text})`]) {
          add(`Which result takes precedence: ${earlier} or ${later}`, copy =>
            put(copy, changedExpression(binding, head.from, head.to, `(${head.text}) && ${test} `)));
        }
      }
    };
    for (const [name, binding] of Object.entries(original.return.record)) {
      const label = words.field(`${entrypoint}.${name}`).label;
      const put = (copy, next) => { copy.return.record[name] = next; };
      conditions(binding, put, `/programs/${index}/source/return/record/${name}`);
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
      if (binding && used.has(id)) conditions(binding, (copy, next) => { copy.steps[at].let = next; },
        `/programs/${index}/source/steps/${at}/let`);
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
