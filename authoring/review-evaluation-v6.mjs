// Appended to the retained review modules. Only the evaluation copies change;
// the rule description, case runner and older packet stay intact.
function enumTest(node, scope) {
  if (node.op !== '==' && node.op !== '!=') return;
  const [left, right] = node.args;
  const [field, literal] = left.field ? [left, right] : [right, left];
  const input = scope.records.input;
  if (typeof field.field !== 'string' || field.args || !field.field.startsWith(`${input.id}.`)) return;
  const name = field.field.slice(input.id.length + 1);
  const declaration = input.fields[name];
  const type = scope.types[declaration?.type ?? declaration];
  if (declaration?.optional || type?.kind !== 'enum' || !type.values.includes(literal.value)) return;
  return { name, value: literal.value, equal: node.op === '==' };
}

// If the first test fixes the enum value, the second test on that exact field
// can have only one truth value. Other predicates still need both witnesses.
function fixedLaterTest(first, second, scope) {
  const earlier = enumTest(first, scope), later = enumTest(second, scope);
  if (earlier?.equal && later?.name === earlier.name)
    return (earlier.value === later.value) === later.equal;
}

export function alteredEvaluationProgramsV6(programs, entries, semantics, names) {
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
    const uses = new Map();
    function dependencies(node, gate) {
      if (node.name) {
        const paths = uses.get(node.name) ?? [];
        if (!paths.some(path => same(path, gate))) paths.push(gate);
        uses.set(node.name, paths);
      } else if (node.if) {
        dependencies(node.if, gate);
        const test = resolve(node.if, scope);
        dependencies(node.yes, all([gate, test]));
        dependencies(node.no, all([gate, not(test)]));
      } else {
        for (const value of Object.values(node)) {
          if (Array.isArray(value)) value.forEach(child => dependencies(child, gate));
          else if (record(value)) dependencies(value, gate);
        }
      }
    }
    const conditions = (binding, put, path, gate = { value: true }) => {
      if (!binding.cel) return;
      const parts = [], ends = [];
      const tree = parse(binding.cel, parts, ends);
      requireOrderedChoices(tree, path, scope);
      dependencies(tree, gate);
      for (const { from, to, neutral, node } of parts)
        add(flat(words.describe(resolve(node, scope))), copy => put(copy, changedExpression(binding, from, to, neutral)));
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
        const earlier = resolve(first.path.at(-1), scope), later = resolve(second.path.at(-1), scope);
        const fixed = fixedLaterTest(earlier, later, scope);
        const gates = first.path.slice(0, -1).map(test => flat(words.describe(resolve(test, scope))));
        if (gate.value !== true) gates.unshift(flat(words.describe(gate)));
        for (const laterHolds of [true, false]) {
          if (fixed !== undefined && fixed !== laterHolds) continue;
          const required = [...gates, flat(words.describe(earlier)), flat(words.describe(laterHolds ? later : not(later)))];
          const test = laterHolds ? `!(${tail.text})` : `(${tail.text})`;
          add(`Show the earlier result when ${required.map(part => `(${part})`).join(' and ')}`, copy =>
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
      if (binding && uses.has(id)) conditions(binding, (copy, next) => { copy.steps[at].let = next; },
        `/programs/${index}/source/steps/${at}/let`, any(uses.get(id)));
    }
    need(altered.some(copy => copy.index === index && copy.kind === 'evaluation'),
      `/programs/${index}/source/return`, 'an evaluation result that can be checked independently');
  }
  return altered;
}
