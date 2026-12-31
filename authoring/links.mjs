import { read } from './programs.mjs';
import { record } from './shared.mjs';

// The review parser keeps each resolved read's exact argument object. Only
// fields that flow into the return, a write's arguments or its guard count.
function consumesOccurrence(nodes, matches) {
  if (Array.isArray(nodes)) return nodes.some(value => consumesOccurrence(value, matches));
  return record(nodes) && (matches(nodes) || Object.values(nodes).some(value => consumesOccurrence(value, matches)));
}

export function reviewDependencies(candidate, entries, semantics, isolation) {
  if (!candidate.agreement.dependencies?.some(row => row.mode === 'linked'))
    return { dependencies: candidate.agreement.dependencies, witnesses: [] };
  const programs = new Map(candidate.programs.map(program => [program.entrypoint, {
    read: read(program, entries), steps: JSON.parse(program.source).steps,
  }]));
  const within = (part, whole) => part === whole || part.startsWith(`${whole}.`);
  const availableAt = (operation, only) => only ? [only] : entries.flatMap(entry =>
    Object.hasOwn(entry.capabilities, operation) ? Object.keys(entry.entrypoints) : []);
  const endpoint = ({ hook, step }, declaration, only, effect) => {
    if (only && only !== hook) return null;
    const program = programs.get(hook);
    if (step === null) return effect !== 'WRITE' && within(declaration, hook) ? { program: program.read } : null;
    const index = program.steps.findIndex(item => item.id === step);
    const call = program.read.steps.find(item => item.index === index);
    if (!call || !within(declaration, call.id) || effect && call.operation.effect !== effect
        || new Set(availableAt(call.id, only)).size !== 1) return null;
    return { call, program: program.read };
  };
  const witnesses = [];
  const dependencies = candidate.agreement.dependencies.map(({ links, ...row }, index) => ({ ...row, links: links.map((link, number) => {
    const path = `/agreement/dependencies/${index}/links/${number}`;
    const fact = semantics.relationships[link.relationship];
    const from = fact && endpoint(link.from, fact.from, fact.during, fact.kind === 'visibility' ? 'WRITE' : undefined);
    const to = fact && endpoint(link.to, fact.to, fact.readDuring, fact.kind === 'visibility' ? 'READ' : undefined);
    if (!from || !to) return { problem: path };
    const left = Object.fromEntries(from.call?.args ?? []), right = Object.fromEntries(to.call?.args ?? []);
    const field = from.call && fact.from.slice(from.call.id.length + 1);
    if (field && !Object.hasOwn(left, field)) return { problem: path };
    if (fact.kind === 'visibility') {
      const writes = to.program.steps.filter(step => step.operation.effect === 'WRITE');
      const results = [to.program.result, ...writes.flatMap(step => [step.when, step.args])];
      const scope = to.program.scope.records[link.to.step ?? 'input'];
      const prefix = `${scope.id}.`;
      const consumes = node => typeof node.field === 'string' && node.field.startsWith(prefix)
        && Object.hasOwn(scope.fields, node.field.slice(prefix.length)) && node.args === scope.args
        && (fact.to === scope.id || fact.to === node.field);
      if (!consumesOccurrence(results, consumes)) return { problem: path };
    }
    if (fact.match && !Object.entries(fact.match).every(([a, b]) =>
      Object.hasOwn(left[a] ?? {}, 'value') && left[a].value === right[b]?.value && left[a].type === right[b]?.type)) return { problem: path };
    const example = candidate.cases.find(item => item.id === link.example);
    const hasHook = (action, hook) => isolation.operations.some(({ id, entrypoints }) => id === action.operation && entrypoints.includes(hook));
    if (!example.actions.some((action, i) => hasHook(action, link.from.hook) &&
        (hasHook(action, link.to.hook) || example.actions.slice(i + 1).some(later =>
          hasHook(later, link.to.hook) && !hasHook(later, link.from.hook))))) return { problem: path };
    witnesses.push({ example: link.example, from: link.from.hook, to: link.to.hook });
    return { ...link, declaration: fact };
  }) }));
  const problem = dependencies.flatMap(row => row.links).find(link => link.problem)?.problem;
  return problem ? { problem } : { dependencies, witnesses };
}
