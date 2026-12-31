// Describes what programs do, from their source and the host's declarations. It never reads the assistant's own text.
// Anything it cannot describe exactly is a problem, not a guess.
import { alteredPrograms } from './altered-copies.mjs';
import { assume, constant, equals, flat, quote, read, wording } from './programs.mjs';
import { need, Problem } from './shared.mjs';

// An enum value, such as a priority, reads with the words of the argument it fills.
const literalValue = (words, node, field) => typeof node.value === 'string' ? words.literal(node, { field }) : words.value(node);
function decision(result, words, entrypoint) {
  const refused = equals(result.decision, 'DENY');
  return { when: words.describe(refused), shows: refused.value === false ? [] : Object.entries(result).filter(([name]) => name !== 'decision').map(([name, node]) => (
    { label: words.field(`${entrypoint}.${name}`).label, value: words.value(assume(node, refused)) })) };
}

function describe(program, semantics, words, view) {
  const { entrypoint, event, steps, result, uses, index } = program, about = semantics.events[entrypoint];
  need(about?.label && about.failure, '/entrypoint', `a description of ${entrypoint}`);
  const decides = event.consumer?.kind === 'DECISION';
  const operation = id => { const known = semantics.operations[id]; need(known?.label, '/source/steps', `a description of ${id}`); return known; };
  const supplied = step => step.args.map(([name, node]) => ({ label: words.field(`${step.id}.${name}`).label,
    value: literalValue(words, node, `${step.id}.${name}`) }));
  const actions = steps.filter(step => step.operation.effect === 'WRITE').map(step => {
    const known = operation(step.id), path = `/source/steps/${step.index}`;
    try {
      const given = new Set(step.args.map(([name]) => name));
      return { does: known.label, when: words.describe(step.when),
        values: supplied(step),
        unset: Object.entries(step.operation.parameters).filter(([name, item]) => item.binding === 'agent' && !given.has(name)).map(([name]) => words.field(`${step.id}.${name}`).label),
        ifNot: known.outcomes.NONE, ifUnknown: known.outcomes.UNKNOWN };
    } catch (error) { if (error instanceof Problem) throw new Problem(`${path}${error.path}`, error.message); throw error; }
  });
  // A handled rejection still ends the rule and never lets the action continue, whatever the handler returns. `ifFails` says what is left.
  const handled = steps.flatMap(step => step.handlers.map(({ code }) => ({ does: operation(step.id).label, code })));
  const terms = [...uses].filter(name => semantics.fields?.[name]?.means).map(name => semantics.fields[name].means);
  return { program: index, entrypoint, event: about.label, startedBy: about.startedBy, ...(decides && { refuses: decision(result, words, entrypoint) }),
    actions, handled, ifFails: about.failure, notes: [...new Set(terms)],
    ...(event.consumer?.kind === 'EVALUATION' && { returns: returned(program, words, view) }) };
}

// What an evaluation returns for each output field. A section reads with its label.
function returned({ entry, entrypoint, event, result }, words, view) {
  const { fields } = entry.types[event.output];
  try {
    return Object.keys(fields).sort().map(name => {
      const { label } = words.field(`${entrypoint}.${name}`), field = fields[name];
      if (!Object.hasOwn(result, name)) return { label, value: 'not set' };
      const describeValue = node => {
        if (node.if) return `if ${flat(words.describe(node.if))}, then (${describeValue(node.yes)}); otherwise (${describeValue(node.no)})`;
        const section = view?.entrypoint === entrypoint && view.sectionField === name && view.sections.find(({ id }) => id === node.value);
        return section ? `${section.label} (${quote(section.id)})` : words.value(node);
      };
      const value = result[name];
      return { label, value: (field.type ?? field) === 'Boolean' && !constant(value)
        ? `yes when ${flat(words.describe(value))}, otherwise no` : describeValue(value) };
    });
  } catch (error) { if (error instanceof Problem) throw new Problem('/source/return', error.message); throw error; }
}

// Returns {rules} in program order, or {problem: {path, expected}} when some part has no exact description or could not be tested.
// `programs` are the ones readCandidate returns. `entries` and `semantics` come from readHostSemantics.
export function reviewPrograms(programs, entries, semantics, names, view) {
  let current = 0;
  try {
    need(semantics, '', 'a semantics document');
    const parsed = programs.map((program, index) => { current = index; return { ...read(program, entries), index }; }), words = wording(semantics, names);
    alteredPrograms(programs, entries, semantics); // Anything that cannot be altered could not be tested.
    return { rules: parsed.map((program, index) => { current = index; return describe(program, semantics, words, view); }) };
  } catch (error) {
    if (!(error instanceof Problem)) throw error;
    return { problem: { path: error.path.startsWith('/programs/') ? error.path : `/programs/${current}${error.path}`, expected: error.message } };
  }
}
