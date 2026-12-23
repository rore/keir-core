// Describes what programs do, from their source and the host's declarations. It never reads the assistant's own text.
// Anything it cannot describe exactly is a problem, not a guess.
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
class Problem extends Error {
  constructor(path, expected) { super(expected); this.path = path; }
}
const need = (valid, path, expected) => { if (!valid) throw new Problem(path, expected); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---- Expressions. The compiler has already checked the source, so this accepts only the closed Keir forms.
const TOKEN = /\s*(?:(\d+)|([A-Za-z_][A-Za-z0-9_]*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(&&|\|\||[=!<>]=|[-+*/<>!?:.,()]))/y;
const ESCAPES = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"', '`': '`', '?': '?' };
const unquote = raw => raw.slice(1, -1).replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, code) => {
  if (code.length === 5) return String.fromCharCode(parseInt(code.slice(1), 16));
  need(Object.hasOwn(ESCAPES, code), '', 'a supported text escape');
  return ESCAPES[code];
});
// Also lists, on request, each part of an "and" or "or", and each text a choice can end in with the tests that lead to it.
// Both carry their place in the source.
function parse(source, parts = [], ends = []) {
  const tokens = [], path = [];
  TOKEN.lastIndex = 0;
  for (let at = 0; source.slice(at).trim(); at = TOKEN.lastIndex) {
    const match = TOKEN.exec(source);
    need(match, '', 'a supported expression');
    const [, number, name, text, sign] = match;
    tokens.push({ ...(number !== undefined ? { number } : name !== undefined ? { name } : text !== undefined ? { text: unquote(text) } : { sign }),
      to: TOKEN.lastIndex, from: TOKEN.lastIndex - match[0].trimStart().length });
  }
  let next = 0;
  const is = sign => tokens[next]?.sign === sign;
  const take = sign => is(sign) && !!++next;
  const expect = sign => need(take(sign), '', `${sign} in the expression`);
  const chain = (read, signs) => () => {
    let left = read();
    for (;;) {
      const sign = signs.find(item => item === 'in' ? tokens[next]?.name === 'in' : is(item));
      if (!sign) return left;
      next++;
      left = { op: sign, args: [left, read()] };
    }
  };
  const primary = () => {
    const token = tokens[next++];
    need(token, '', 'a complete expression');
    if (token.text !== undefined) { ends.push({ from: token.from, to: token.to, value: token.text, path: [...path] }); return { value: token.text }; }
    if (token.number !== undefined) return { number: token.number };
    if (token.sign === '(') { const inner = choice(); expect(')'); return inner; }
    need(token.name, '', 'a supported expression');
    if (token.name === 'true' || token.name === 'false') return { value: token.name === 'true' };
    if (!take('(')) return { name: token.name };
    const args = [];
    if (!take(')')) { do args.push(choice()); while (take(',')); expect(')'); }
    return { call: token.name, args };
  };
  const member = () => {
    let left = primary();
    while (take('.')) { const field = tokens[next++]?.name; need(field, '', 'a field name'); left = { of: left, field }; }
    return left;
  };
  const unary = () => take('!') ? not(unary()) : take('-') ? { op: 'negative', args: [unary()] } : member();
  const compare = chain(chain(chain(unary, ['*', '/']), ['+', '-']), ['==', '!=', '<=', '>=', '<', '>', 'in']);
  const placed = work => { const first = next, node = work(); return { node, from: tokens[first].from, to: tokens[next - 1].to }; };
  const operands = (work, sign, neutral, join) => () => {
    const found = [placed(work)];
    while (take(sign)) found.push(placed(work));
    if (found.length > 1) parts.push(...found.map(item => ({ ...item, neutral })));
    return join(found.map(({ node }) => node));
  };
  const either = operands(operands(compare, '&&', 'true', all), '||', 'false', any);
  const choice = () => {
    const mark = ends.length, { node: test } = placed(either);
    if (!take('?')) return test;
    ends.length = mark; // Text inside a test is not a result.
    const branch = when => { path.push(when); const found = placed(choice); path.pop(); return found; };
    const yes = branch(test); expect(':');
    const no = branch(not(test));
    if (constant(no.node) && !constant(yes.node)) parts.push({ ...yes, neutral: String(!no.node.value) });
    if (constant(yes.node) && !constant(no.node)) parts.push({ ...no, neutral: String(!yes.node.value) });
    return pick(test, yes.node, no.node);
  };
  const tree = choice();
  need(next === tokens.length, '', 'one complete expression');
  return tree;
}

// ---- Logic, kept simple enough to read back.
const constant = node => typeof node.value === 'boolean';
function join(kind, parts, stop) {
  const flat = [];
  for (const part of parts.flatMap(item => item[kind] ?? [item])) {
    if (constant(part)) { if (part.value === stop) return { value: stop }; }
    else if (!flat.some(item => same(item, part))) flat.push(part);
  }
  // Inside "a and (not a or b)", "not a" can never hold, so "a and b" says the same. "a and (a or b)" is just "a". The same goes for "or".
  const other = kind === 'all' ? 'any' : 'all';
  for (const [at, item] of flat.entries()) {
    const near = flat.filter(part => part !== item), kept = item[other]?.filter(part => !near.some(fact => same(not(fact), part)));
    if (!kept) continue;
    if (kept.some(part => near.some(fact => same(fact, part)))) return join(kind, near, stop);
    if (kept.length < item[other].length) return join(kind, flat.with(at, join(other, kept, !stop)), stop);
  }
  return flat.length === 0 ? { value: !stop } : flat.length === 1 ? flat[0] : { [kind]: flat };
}
const all = parts => join('all', parts, false);
const any = parts => join('any', parts, true);
function not(node) {
  if (constant(node)) return { value: !node.value };
  if (node.not) return node.not;
  if (node.all) return any(node.all.map(not));
  if (node.any) return all(node.any.map(not));
  if (node.op === '==' || node.op === '!=') return { op: node.op === '==' ? '!=' : '==', args: node.args };
  return { not: node };
}
function pick(test, yes, no) {
  if (constant(test)) return test.value ? yes : no;
  if (same(yes, no)) return yes;
  if (constant(yes) || constant(no)) return any([all([test, yes]), all([not(test), no])]);
  return { if: test, yes, no };
}
// When this value equals the given text.
function equals(node, text) {
  if (typeof node.value === 'string') return { value: node.value === text };
  if (node.if) return any([all([node.if, equals(node.yes, text)]), all([not(node.if), equals(node.no, text)])]);
  return { op: '==', args: [node, { value: text }] };
}
// The value once the test is known to be true.
function assume(node, test) {
  if (!node.if) return node;
  const facts = test.all ?? [test], holds = item => (item.all ?? [item]).every(part => facts.some(fact => same(fact, part)));
  if (holds(node.if)) return assume(node.yes, test);
  if (holds(not(node.if)) || (node.if.all ?? []).some(part => holds(not(part)))) return assume(node.no, test);
  return { ...node, yes: assume(node.yes, test), no: assume(node.no, test) };
}

function resolve(node, scope) {
  const go = item => resolve(item, scope);
  if (node.name) { need(Object.hasOwn(scope.values, node.name), '', `a known value instead of ${node.name}`); return scope.values[node.name]; }
  if (node.of) {
    need(node.of.name && Object.hasOwn(scope.records, node.of.name), '', 'a field of the input or of an earlier result');
    const { id, args } = scope.records[node.of.name];
    const declared = scope.records[node.of.name].fields?.[node.field], type = declared?.type ?? declared;
    return { field: `${id}.${node.field}`, ...(args && { args }), ...(scope.types?.[type]?.kind === 'nominal' && { type }) };
  }
  if (node.call) return { call: node.call, args: node.args.map(go) };
  if (node.op) return { op: node.op, args: node.args.map(go) };
  if (node.all) return all(node.all.map(go));
  if (node.any) return any(node.any.map(go));
  if (node.not) return not(go(node.not));
  if (node.if) return pick(go(node.if), go(node.yes), go(node.no));
  return node;
}

// ---- Words. Every name comes from the host's document.
const UNITS = [[604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute'], [1, 'second']];
function period(text) {
  const seconds = Number(/^(\d+)s$/.exec(text)?.[1]);
  need(Number.isSafeInteger(seconds), '', 'a whole number of seconds');
  const [size, unit] = UNITS.find(([size]) => seconds >= size && seconds % size === 0) ?? [1, 'second'];
  return `${seconds / size} ${unit}${seconds / size === 1 ? '' : 's'}`;
}
const quote = text => text === '' ? 'empty text' : `“${text}”`;
// `names` holds the host's display names for exact IDs, such as {UserId: {u7: 'Sam'}}.
function wording(semantics, names = {}) {
  const named = (type, id) => type && Object.hasOwn(names[type] ?? {}, id) ? names[type][id] : quote(id);
  const field = id => {
    const known = semantics.fields?.[id];
    need(known, '', `a description of ${id}`);
    return known;
  };
  const literal = (node, other) => typeof node.value !== 'string' ? value(node)
    : other?.field && Object.hasOwn(field(other.field).values ?? {}, node.value) ? field(other.field).values[node.value] : named(node.type ?? other?.type, node.value);
  // {title} in the host's words stands for the value the program supplied to that operation.
  const fill = (text, { field: id, args }) => text.replace(/\{([A-Za-z][A-Za-z0-9]*)\}/g, (_, name) => {
    need(args && Object.hasOwn(args, name), '', `a value for ${name} in the description of ${id}`);
    return value(args[name]);
  });
  function value(node) {
    if (typeof node.value === 'string') return named(node.type, node.value);
    if (constant(node)) return node.value ? 'yes' : 'no';
    if (node.number !== undefined) return node.number;
    if (node.field) return fill(field(node.field).label, node);
    if (node.if) return `${value(node.yes)} when ${sentence(node.if)}, otherwise ${value(node.no)}`;
    if (node.call === 'timestamp' || node.call === 'decimal') return node.args[0].value;
    if (node.call === 'duration') return period(node.args[0].value);
    if (node.call === 'size') return `the number of items in ${value(node.args[0])}`;
    if (node.op === '+' && node.args[1].call === 'duration') return `${value(node.args[1])} after ${value(node.args[0])}`;
    if (['+', '-', '*', '/'].includes(node.op)) return `(${value(node.args[0])} ${node.op} ${value(node.args[1])})`;
    if (node.op === 'negative') return `-${value(node.args[0])}`;
    throw new Problem('', 'a value that can be described');
  }
  const compared = { '==': 'is', '!=': 'is not', '<': 'is before', '>': 'is after', '<=': 'is at most', '>=': 'is at least' };
  function condition(node) {
    if (node.field) {
      const { values } = field(node.field);
      need(values?.true && values.false, '', `what true and false mean for ${node.field}`);
      return fill(values.true, node);
    }
    if (node.not?.field) { condition(node.not); return fill(field(node.not.field).values.false, node.not); }
    if (node.op === 'in') return `${literal(node.args[0])} is one of ${value(node.args[1])}`;
    if (node.not?.op === 'in') return `${literal(node.not.args[0])} is not one of ${value(node.not.args[1])}`;
    if (node.call === 'has') return `${value(node.args[0])} is set`;
    if (node.not?.call === 'has') return `${value(node.not.args[0])} is not set`;
    if (compared[node.op]) {
      const [left, right] = node.args;
      return `${literal(left, right)} ${compared[node.op]} ${literal(right, left)}`;
    }
    if (node.not) return `not (${condition(node.not)})`;
    throw new Problem('', 'a condition that can be described');
  }
  const describe = node => constant(node) ? node.value ? 'always' : 'never'
    : node.all ? { all: node.all.map(describe) } : node.any ? { any: node.any.map(describe) } : condition(node);
  const sentence = node => flat(describe(node));
  return { field, value, literal, describe };
}
const flat = when => typeof when === 'string' ? when
  : (when.all ?? when.any).map(part => typeof part === 'string' ? part : `(${flat(part)})`).join(when.all ? ' and ' : ' or ');

// ---- One program.
const fieldsUsed = (node, found = new Set()) => {
  if (Array.isArray(node)) node.forEach(item => fieldsUsed(item, found));
  else if (record(node)) { if (typeof node.field === 'string') found.add(node.field); Object.values(node).forEach(item => fieldsUsed(item, found)); }
  return found;
};
function read({ model, entrypoint, source }, entries) {
  const entry = entries.find(item => item.model?.digest === model && Object.hasOwn(item.entrypoints ?? {}, entrypoint));
  need(entry, '/entrypoint', 'an event in the current catalog');
  const program = typeof source === 'string' ? JSON.parse(source) : source;
  const scope = { values: {}, records: { input: { id: entrypoint, fields: entry.types?.[entry.entrypoints[entrypoint].input]?.fields } }, types: entry.types }, steps = [], uses = new Set([entrypoint]);
  const at = (path, work) => { try { return work(); } catch (error) { if (error instanceof Problem) throw new Problem(`${path}${error.path}`, error.message); throw error; } };
  const bind = binding => {
    const node = Object.hasOwn(binding, 'cel') ? resolve(parse(binding.cel), scope) : { value: binding.literal, ...(binding.type && { type: binding.type }) };
    fieldsUsed(node).forEach(name => uses.add(name));
    return node;
  };
  const bindings = (values, path) => Object.entries(values).map(([name, item]) => [name, at(`${path}/${name}`, () => bind(item))]);
  for (const [index, step] of program.steps.entries()) {
    const path = `/source/steps/${index}`;
    if (step.let) { scope.values[step.id] = at(path, () => bind(step.let)); continue; }
    const operation = entry.capabilities?.[step.call];
    need(operation, `${path}/call`, 'an operation in the current catalog');
    uses.add(step.call);
    steps.push({ index, id: step.call, operation, when: step.when ? scope.values[step.when] : { value: true }, args: bindings(step.args, `${path}/args`),
      handlers: Object.entries(step.onError ?? {}).map(([code, handler]) => ({ code, result: Object.fromEntries(bindings(handler.record, `${path}/onError/${code}`)) })) });
    scope.records[step.id] = { id: step.call, args: Object.fromEntries(steps.at(-1).args), fields: entry.types?.[operation.result]?.fields };
  }
  return { entry, event: entry.entrypoints[entrypoint], entrypoint, steps, uses, result: Object.fromEntries(bindings(program.return.record, '/source/return')) };
}

// An enum value, such as a priority, reads with the words of the argument it fills.
const literalValue = (words, node, field) => typeof node.value === 'string' ? words.literal(node, { field }) : words.value(node);
function decision(result, words, entrypoint) {
  const refused = equals(result.decision, 'DENY');
  return { when: words.describe(refused), shows: refused.value === false ? [] : Object.entries(result).filter(([name]) => name !== 'decision').map(([name, node]) => (
    { label: words.field(`${entrypoint}.${name}`).label, value: words.value(assume(node, refused)) })) };
}

// Whether the host's link applies: the write supplies the named argument, in the named event, for the object the other program reads.
function linked(link, step, program, other) {
  const [name, given] = [link.from.slice(step.id.length + 1), Object.fromEntries(step.args)];
  if (link.from !== step.id && !link.from.startsWith(`${step.id}.`) || !other.uses.has(link.to)) return false;
  if (link.during && link.during !== program.entrypoint) return false;
  if (Object.hasOwn(step.operation.parameters, name) && !Object.hasOwn(given, name)) return false;
  const reads = other.steps.filter(item => link.to === item.id || link.to.startsWith(`${item.id}.`));
  return !link.match || reads.some(item => Object.entries(link.match).every(([from, to]) => {
    const [left, right] = [given[from], Object.fromEntries(item.args)[to]];
    return typeof left?.value !== 'string' || typeof right?.value !== 'string' || left.value === right.value;
  }));
}
function describe(program, others, semantics, words) {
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
        ifNot: known.outcomes.NONE, ifUnknown: known.outcomes.UNKNOWN,
        // What another program then sees, when the host links the two.
        later: others.flatMap(other => semantics.relationships.filter(link => link.otherwise && linked(link, step, program, other)).map(link => ({ in: semantics.events[other.entrypoint].label, sees: link.otherwise }))) };
    } catch (error) { if (error instanceof Problem) throw new Problem(`${path}${error.path}`, error.message); throw error; }
  });
  const handled = steps.flatMap(step => step.handlers.map(({ code, result }) => (
    { does: operation(step.id).label, code, ...(decides && { refuses: decision(result, words, entrypoint) }) })));
  const terms = [...uses].filter(name => semantics.fields?.[name]?.means).map(name => semantics.fields[name].means);
  return { program: index, entrypoint, event: about.label, startedBy: about.startedBy, ...(decides && { refuses: decision(result, words, entrypoint) }),
    actions, handled, ifFails: about.failure, notes: [...new Set(terms)] };
}

// Returns {rules} in program order, or {problem: {path, expected}} when some part has no exact description or could not be tested.
// `programs` are the ones readCandidate returns. `entries` and `semantics` come from readHostSemantics.
export function reviewPrograms(programs, entries, semantics, names) {
  let current = 0;
  try {
    need(semantics, '', 'a semantics document');
    const parsed = programs.map((program, index) => { current = index; return { ...read(program, entries), index }; }), words = wording(semantics, names);
    alteredPrograms(programs, entries, semantics); // Anything that cannot be altered could not be tested.
    return { rules: parsed.map((program, index) => { current = index; return describe(program, parsed.filter(other => other !== program), semantics, words); }) };
  } catch (error) {
    if (!(error instanceof Problem)) throw error;
    return { problem: { path: error.path.startsWith('/programs/') ? error.path : `/programs/${current}${error.path}`, expected: error.message } };
  }
}

// The same review as plain lines, for a transcript or a log.
export function reviewLines({ rules }) {
  const values = items => items.map(({ label, value }) => `${label}: ${value}`).join('; ');
  return rules.flatMap(rule => [rule.event,
    ...(rule.refuses ? [rule.refuses.when === 'never' ? '  Never refuses.' : `  Refuses when: ${flat(rule.refuses.when)}${rule.refuses.shows.length ? `\n    ${values(rule.refuses.shows)}` : ''}`] : []),
    ...rule.actions.flatMap(action => [`  ${action.does}, when: ${flat(action.when)}`, `    ${values(action.values)}`,
      ...(action.unset.length ? [`    Not set: ${action.unset.join(', ')}`] : []),
      `    If this does not happen: ${action.ifNot}`, `    If this is unclear: ${action.ifUnknown}`,
      ...action.later.map(link => `    Then, ${link.in.toLowerCase()}: ${link.sees}`)]),
    ...rule.handled.map(item => `  If “${item.does}” is rejected with ${item.code}: ${item.refuses ? `refuses when ${flat(item.refuses.when)}` : 'the rule stops there.'}`),
    `  If this rule itself fails: ${rule.ifFails}`,
    ...rule.notes.map(note => `  Note: ${note}`)]);
}

// ---- Altered copies. An example that shows the rule working gives a different result for each of them.
// `never`: a refusal or an action that never happens. `always`: one that always happens.
// `condition`, `value`, `handler`: one condition, supplied value or rejection handler left out or changed.
export function alteredPrograms(programs, entries, semantics, names) {
  const altered = [], words = wording(semantics, names);
  for (const [index, program] of programs.entries()) {
    const { entry, event, entrypoint } = read(program, entries), original = JSON.parse(program.source);
    const add = (kind, what, change) => {
      const source = structuredClone(original);
      change(source);
      const text = JSON.stringify(source);
      if (text === program.source || altered.some(item => item.index === index && item.program.source === text)) return;
      altered.push({ kind, rule: semantics.events[entrypoint].label, what, index, program: { ...program, source: text } });
    };
    const splice = (cel, { from, to }, value) => `${cel.slice(0, from)}${value}${cel.slice(to)}`;
    const scope = { values: {}, records: { input: { id: entrypoint, fields: entry.types[event.input].fields } }, types: entry.types };
    const known = node => flat(words.describe(resolve(node, scope)));
    for (const [at, step] of original.steps.entries()) {
      if (step.let) {
        const parts = [];
        if (step.let.cel) {
          parse(step.let.cel, parts);
          for (const part of parts) add('condition', known(part.node), source => { source.steps[at].let.cel = splice(step.let.cel, part, part.neutral); });
          scope.values[step.id] = resolve(parse(step.let.cel), scope);
        } else scope.values[step.id] = { value: step.let.literal };
        continue;
      }
      scope.records[step.id] = { id: step.call, args: Object.fromEntries(Object.entries(step.args).map(([name, item]) => [name, item.cel ? resolve(parse(item.cel), scope) : { value: item.literal, type: item.type }])),
        fields: entry.types[entry.capabilities[step.call].result]?.fields };
      const operation = entry.capabilities[step.call], does = semantics.operations[step.call].label;
      for (const code of Object.keys(step.onError ?? {})) add('handler', `${does}: ${code}`, source => { delete source.steps[at].onError[code]; });
      if (operation.effect !== 'WRITE') continue;
      const guard = step.when ?? `${step.id}Runs`;
      for (const [kind, literal] of [['never', false], ['always', true]]) {
        if (!step.when && literal) continue;
        add(kind, does, source => {
          const target = source.steps[at];
          if (step.when) source.steps.find(item => item.id === guard).let = { literal };
          else { target.when = guard; source.steps.splice(at, 0, { id: guard, let: { literal } }); }
        });
      }
      for (const [name, binding] of Object.entries(step.args)) {
        const what = `${does}: ${words.field(`${step.call}.${name}`).label}`;
        if (operation.parameters[name].optional) add('value', what, source => { delete source.steps[at].args[name]; });
        else if (typeof binding.literal === 'string' && !binding.type) add('value', what, source => { source.steps[at].args[name].literal += ' (changed)'; });
      }
    }
    if (event.consumer?.kind !== 'DECISION') continue;
    // The decision may be written in place or as an earlier named value.
    const inPlace = original.return.record.decision, name = original.steps.find(step => step.let && step.id === inPlace.cel?.trim());
    const binding = name?.let ?? inPlace, home = source => name ? source.steps.find(step => step.id === name.id).let : source.return.record.decision;
    const ends = [];
    if (binding.cel) parse(binding.cel, [], ends);
    for (const end of ends.filter(({ value }) => value === 'DENY' || value === 'ALLOW')) {
      const refuses = end.value === 'DENY';
      add(refuses ? 'never' : 'always', `${refuses ? 'Refuse' : 'Allow'}: ${known(all(end.path))}`,
        source => { home(source).cel = splice(binding.cel, end, refuses ? "'ALLOW'" : "'DENY'"); });
    }
    need(ends.length || binding.literal, `/programs/${index}/source/return/decision`, 'a decision written as a choice between ALLOW and DENY');
    if (binding.literal === 'DENY') add('never', 'Refuse: always', source => { home(source).literal = 'ALLOW'; });
  }
  return altered;
}

// What a revision changes in the examples of the saved version: [{id, kept, changes}]. A new example is not listed.
// A change is {step, added: true}, {step, removed: true} or {step, part, name, before, after}. Steps are counted from 1;
// step 0 is the starting state. `before` or `after` is left out when there was or is no value.
export function changedExamples(saved, cases) {
  const rows = ({ initial, actions, expected }) => [{ initial }, ...actions.map(({ operation, args }, at) => ({ action: { operation }, args, facts: expected[at].facts }))];
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  const differences = (was, is, name = '') => [...new Set([...Object.keys(was), ...Object.keys(is)])].flatMap(key => {
    const [before, after] = [was[key] ?? undefined, is[key] ?? undefined], path = name + key;
    if (record(before) && record(after) && Object.keys(before).length && Object.keys(after).length) return differences(before, after, `${path}.`);
    return ordered(before) === ordered(after) ? [] : [{ name: path, ...(before !== undefined && { before }), ...(after !== undefined && { after }) }];
  });
  return saved.flatMap(old => {
    const now = cases.find(({ id }) => id === old.id);
    if (!now) return [{ id: old.id, kept: false, changes: [] }];
    const [first, second] = [rows(old), rows(now)];
    const changes = Array.from({ length: Math.max(first.length, second.length) }, (_, step) => !first[step] ? [{ step, added: true }]
      : !second[step] ? [{ step, removed: true }]
      : Object.keys(first[step]).flatMap(part => differences(first[step][part], second[step][part]).map(change => ({ step, part, ...change })))).flat();
    return changes.length ? [{ id: old.id, kept: true, changes }] : [];
  });
}
const ordered = value => JSON.stringify(value, (_, item) => item && typeof item === 'object' && !Array.isArray(item)
  ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : 1)) : item);
