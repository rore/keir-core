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
// Also lists, on request, each part of an "and" or "or", and each result a choice can end in with the tests that lead to it.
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
    if (token.text !== undefined) return { value: token.text };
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
    const mark = ends.length, whole = placed(either), test = whole.node;
    if (!take('?')) {
      // A choice in parentheses has already listed its own results.
      if (ends.length === mark) ends.push({ ...whole, path: [...path] });
      return test;
    }
    ends.length = mark; // Nothing inside a test is a result.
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
    return { field: `${id}.${node.field}`, ...(args && { args }), ...((type === 'Timestamp' || scope.types?.[type]?.kind === 'nominal') && { type }) };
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
const ROUNDING = { UNNECESSARY: 'only when that is already exact', DOWN: 'toward zero', FLOOR: 'down', CEILING: 'up',
  HALF_UP: 'to the nearest, and a half away from zero', HALF_EVEN: 'to the nearest, and a half to the even digit' };
const isTime = node => node.type === 'Timestamp' || node.call === 'timestamp' || node.op === '+' && node.args[1].call === 'duration' || !!node.if && isTime(node.yes);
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
  const fill = (text, { field: id, args }, item) => text.replace(/\{(#item|[A-Za-z][A-Za-z0-9]*)\}/g, (match, name) => {
    if (name === '#item') return item ?? match;
    need(args && Object.hasOwn(args, name), '', `a value for ${name} in the description of ${id}`);
    return value(args[name]);
  });
  // A choice inside a longer value needs its own brackets.
  const part = node => node.if ? `(${value(node)})` : value(node);
  const rounded = (text, [scale, mode]) => `${text}, rounded to ${scale.number} decimal place${scale.number === '1' ? '' : 's'} ${ROUNDING[mode.value]}`;
  function value(node) {
    if (['Integer', 'Decimal'].includes(node.type) && node.value !== undefined) return node.value;
    if (typeof node.value === 'string') return named(node.type, node.value);
    if (constant(node)) return node.value ? 'yes' : 'no';
    if (node.number !== undefined) return node.number;
    if (node.field) return fill(field(node.field).label, node);
    if (node.if) return `${value(node.yes)} when ${sentence(node.if)}, otherwise ${value(node.no)}`;
    if (node.call === 'timestamp' || node.call === 'decimal') return node.args[0].value;
    if (node.call === 'duration') return period(node.args[0].value);
    if (node.call === 'size') return `the number of items in ${value(node.args[0])}`;
    if (['toDecimal', 'toInteger'].includes(node.call)) return value(node.args[0]); // Exact, or the rule fails.
    if (node.call === 'round') return `(${rounded(part(node.args[0]), node.args.slice(1))})`;
    if (node.call === 'multiplyRounded' || node.call === 'divideRounded')
      return `(${rounded(`${part(node.args[0])} ${node.call === 'divideRounded' ? '/' : '*'} ${part(node.args[1])}`, node.args.slice(2))})`;
    if (node.op === '+' && node.args[1].call === 'duration') return `${value(node.args[1])} after ${part(node.args[0])}`;
    if (['+', '-', '*', '/'].includes(node.op)) return `(${part(node.args[0])} ${node.op} ${part(node.args[1])})`;
    if (node.op === 'negative') return `-${part(node.args[0])}`;
    throw new Problem('', 'a value that can be described');
  }
  const compared = { '==': 'is', '!=': 'is not', '<': 'is less than', '>': 'is more than', '<=': 'is at most', '>=': 'is at least' };
  const side = (node, other) => node.if ? part(node) : literal(node, other);
  function condition(node) {
    if (node.field) {
      const { values } = field(node.field);
      need(values?.true && values.false, '', `what true and false mean for ${node.field}`);
      return fill(values.true, node);
    }
    if (node.not?.field) { condition(node.not); return fill(field(node.not.field).values.false, node.not); }
    if (node.op === 'in' || node.not?.op === 'in') {
      const [member, list] = (node.not ?? node).args, item = side(member, list);
      const contains = list.field && field(list.field).contains;
      return contains ? fill(contains[!node.not], list, item)
        : `${part(list)} ${node.not ? 'do not include' : 'include'} ${item}`;
    }
    if (node.call === 'has') return `${value(node.args[0])} is set`;
    if (node.not?.call === 'has') return `${value(node.not.args[0])} is not set`;
    if (compared[node.op]) {
      const [left, right] = node.args;
      const relation = node.op === '<' && isTime(left) ? 'is before' : node.op === '>' && isTime(left) ? 'is after' : compared[node.op];
      return `${side(left, right)} ${relation} ${side(right, left)}`;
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
  return { entry, event: entry.entrypoints[entrypoint], entrypoint, scope, steps, uses, result: Object.fromEntries(bindings(program.return.record, '/source/return')) };
}

// An enum value, such as a priority, reads with the words of the argument it fills.
const literalValue = (words, node, field) => typeof node.value === 'string' ? words.literal(node, { field }) : words.value(node);
function decision(result, words, entrypoint) {
  const refused = equals(result.decision, 'DENY');
  return { when: words.describe(refused), shows: refused.value === false ? [] : Object.entries(result).filter(([name]) => name !== 'decision').map(([name, node]) => (
    { label: words.field(`${entrypoint}.${name}`).label, value: words.value(assume(node, refused)) })) };
}

// Whether the host's link applies: the write supplies the named argument, in the named event, for the object the other program reads.
// Only what is certain counts. An operation that several events offer proves no order between them, so its link must name the event.
function linked(link, step, program, other, entries) {
  const [name, given] = [link.from.slice(step.id.length + 1), Object.fromEntries(step.args)];
  if (link.from !== step.id && !link.from.startsWith(`${step.id}.`) || !other.uses.has(link.to)) return false;
  const within = (id, part) => id === part || id.startsWith(`${part}.`);
  const events = id => new Set(entries.flatMap(({ entrypoints, capabilities }) =>
    Object.keys(entrypoints).filter(event => within(id, event) || Object.keys(capabilities ?? {}).some(operation => within(id, operation))))).size;
  if (link.during ? link.during !== program.entrypoint : events(link.from) !== 1) return false;
  if (link.readDuring ? link.readDuring !== other.entrypoint : events(link.to) !== 1) return false;
  if (Object.hasOwn(step.operation.parameters, name) && !Object.hasOwn(given, name)) return false;
  // Two arguments are known to be equal only when both are the same fixed value.
  return !link.match || other.steps.some(item => within(link.to, item.id) && Object.entries(link.match).every(([from, to]) => {
    const [left, right] = [given[from], Object.fromEntries(item.args)[to]];
    return left?.value !== undefined && left.value === right?.value;
  }));
}
function describe(program, others, entries, semantics, words) {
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
        later: others.flatMap(other => semantics.relationships.filter(link => link.otherwise && linked(link, step, program, other, entries)).map(link => ({ in: semantics.events[other.entrypoint].label, sees: link.otherwise }))) };
    } catch (error) { if (error instanceof Problem) throw new Problem(`${path}${error.path}`, error.message); throw error; }
  });
  // A handled rejection still ends the rule and never lets the action continue, whatever the handler returns. `ifFails` says what is left.
  const handled = steps.flatMap(step => step.handlers.map(({ code }) => ({ does: operation(step.id).label, code })));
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
    return { rules: parsed.map((program, index) => { current = index; return describe(program, parsed.filter(other => other !== program), entries, semantics, words); }) };
  } catch (error) {
    if (!(error instanceof Problem)) throw error;
    return { problem: { path: error.path.startsWith('/programs/') ? error.path : `/programs/${current}${error.path}`, expected: error.message } };
  }
}

// The same review as plain lines, for a transcript or a log.
export function reviewLines({ rules }) {
  const values = items => items.map(({ label, value }) => `${label}: ${value}`).join('; ');
  return rules.flatMap(rule => [rule.event, `  Started by: ${rule.startedBy}`,
    ...(rule.refuses ? [rule.refuses.when === 'never' ? '  A completed check allows the host to continue.' : `  Refuses when: ${flat(rule.refuses.when)}${rule.refuses.shows.length ? `\n    ${values(rule.refuses.shows)}` : ''}`] : []),
    ...rule.actions.flatMap(action => [`  ${action.does}, when: ${flat(action.when)}`, `    ${values(action.values)}`,
      ...(action.unset.length ? [`    Not set: ${action.unset.join(', ')}`] : []),
      `    If this does not happen: ${action.ifNot}`, `    If this is unclear: ${action.ifUnknown}`,
      ...action.later.map(link => `    Then, ${link.in.toLowerCase()}: ${link.sees}`)]),
    ...rule.handled.map(item => `  If “${item.does}” is rejected with ${item.code}, the rule stops there: ${rule.ifFails}`),
    `  If this rule itself fails: ${rule.ifFails}`,
    ...rule.notes.map(note => `  Note: ${note}`)]);
}

// ---- Altered copies. An example that shows the rule working gives a different result for each of them.
// `never`: a refusal or an action that never happens. `always`: one that always happens.
// `condition`, `value`, `handler`: one condition, supplied value or rejection handler left out or changed.
// Another value of the same declared type, or nothing when none is certain to be valid.
function different({ literal, cel, type: given }, type, declared) {
  if (declared?.kind === 'enum') { const value = declared.values.find(item => item !== literal); return literal !== undefined && value !== undefined && { literal: value, ...(given && { type: given }) }; }
  if (type === 'String') return literal !== undefined && { literal: `${literal} (changed)` };
  return type === 'Timestamp' && cel && { cel: `(${cel}) + duration('1s')` };
}
export function alteredPrograms(programs, entries, semantics, names) {
  const altered = [], words = wording(semantics, names);
  for (const [index, program] of programs.entries()) {
    const { entry, event, entrypoint, scope } = read(program, entries), original = JSON.parse(program.source);
    const decides = event.consumer?.kind === 'DECISION', results = Object.entries(original.return.record);
    const add = (kind, what, change) => {
      const source = structuredClone(original);
      change(source);
      const text = JSON.stringify(source);
      if (text === program.source || altered.some(item => item.index === index && item.program.source === text)) return;
      altered.push({ kind, rule: semantics.events[entrypoint].label, what, index, program: { ...program, source: text } });
    };
    const splice = (cel, { from, to }, value) => `${cel.slice(0, from)}${value}${cel.slice(to)}`;
    const known = node => flat(words.describe(resolve(node, scope)));
    // Nobody sees the result of an event that only reports, so a condition that serves nothing else needs no example.
    const shown = [...original.steps.flatMap(step => step.call ? [{ cel: step.when }, ...Object.values(step.args)] : []), ...(decides ? results.map(([, binding]) => binding) : [])];
    const used = new Set(), use = ({ cel = '' }) => cel.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g, '').match(/[A-Za-z]\w*/g)?.forEach(name => used.add(name));
    shown.forEach(use);
    for (const step of original.steps.toReversed()) if (step.let && used.has(step.id)) use(step.let);
    // The same conditions count wherever they are written: in a named value, an argument or a decision's result.
    const conditions = (binding, find) => {
      const parts = [];
      if (binding.cel) parse(binding.cel, parts);
      for (const part of parts) add('condition', known(part.node), source => { find(source).cel = splice(binding.cel, part, part.neutral); });
    };
    for (const [at, step] of original.steps.entries()) {
      if (step.let) { if (used.has(step.id)) conditions(step.let, source => source.steps[at].let); continue; }
      const operation = entry.capabilities[step.call], does = semantics.operations[step.call].label;
      for (const [name, binding] of Object.entries(step.args)) conditions(binding, source => source.steps[at].args[name]);
      for (const code of Object.keys(step.onError ?? {})) add('handler', `${does}: ${code}`, source => { delete source.steps[at].onError[code]; });
      if (operation.effect !== 'WRITE') continue;
      const guard = step.when ?? `${step.id}Runs`;
      for (const [kind, literal] of [['never', false], ['always', true]]) {
        if (!step.when && literal) continue;
        add(kind, does, source => {
          const target = source.steps[at];
          if (step.when) source.steps.find(item => item.id === guard).let = { literal };
          else if (source.steps.length < 8) { target.when = guard; source.steps.splice(at, 0, { id: guard, let: { literal } }); }
          else source.steps[at] = { id: step.id, let: { literal } }; // A program has at most eight steps.
        });
      }
      for (const [name, binding] of Object.entries(step.args)) {
        const what = `${does}: ${words.field(`${step.call}.${name}`).label}`;
        const { type, optional } = operation.parameters[name], another = different(binding, type, entry.types[type]);
        // A host may refuse an action without any argument, so the only one gets another value instead.
        if (optional && another && Object.keys(step.args).length === 1) add('value', what, source => { source.steps[at].args[name] = another; });
        else if (optional) add('value', what, source => { delete source.steps[at].args[name]; });
        else if (typeof binding.literal === 'string' && !binding.type) add('value', what, source => { source.steps[at].args[name].literal += ' (changed)'; });
      }
    }
    if (!decides) continue;
    for (const [name, binding] of results) conditions(binding, source => source.return.record[name]);
    // Every place that can refuse or allow, also in an earlier named value that the decision ends in.
    const outcomes = (binding, find, path) => {
      const change = (end, apply) => {
        const when = all([...path, ...end.path]), refuses = end.node.value === 'DENY';
        if (resolve(when, scope).value === false) return; // This outcome can never be reached.
        add(refuses ? 'never' : 'always', `${refuses ? 'Refuse' : 'Allow'}: ${known(when)}`, source => apply(find(source), refuses ? 'ALLOW' : 'DENY'));
      };
      const ends = [];
      if (binding.cel) parse(binding.cel, [], ends);
      else ends.push({ node: { value: binding.literal }, path: [] });
      for (const end of ends) {
        const at = original.steps.findIndex(step => step.let && step.id === end.node.name);
        if (at >= 0) outcomes(original.steps[at].let, source => source.steps[at].let, [...path, ...end.path]);
        else if (['DENY', 'ALLOW'].includes(end.node.value)) change(end, (target, value) => {
          if (binding.cel) target.cel = splice(binding.cel, end, `'${value}'`); else target.literal = value;
        });
        else throw new Problem(`/programs/${index}/source/return/decision`, 'a decision written as a choice between ALLOW and DENY');
      }
    };
    outcomes(original.return.record.decision, source => source.return.record.decision, []);
  }
  return altered;
}

// Runs the examples on the programs, then on every altered copy, and says what they prove:
// - {status: 'FAILED', failures: [{id, step, expected, observed}]}: known results contradict the examples.
// - {status: 'UNAVAILABLE', at}: example `at` gave no usable result. Without `at`, a `never` copy could not be tested.
// - {status: 'UNPROVED', gaps}: every example also passes when an action or a refusal never happens.
// - {status: 'PASSED', gaps}: the proposal can be offered, with its gaps shown.
// A gap is {kind, rule, what, checked}, plus copyId if supplied. `checked` is true when every example passed on the copy, and false when nobody can tell.
//
// The host supplies:
// - run({programs, artifacts, scenario, altered}): runs one example in isolation and returns {outcome, rows, invocations}.
//   `outcome` is the runtime's comparison of `rows` with the expected results. One that does not follow from them is not used. Leave out `invocations` when nothing records which rules ran.
// - compile(copies, expires): the artifact of each copy in order, or null for one that did not compile. `expires` is on the performance.now() clock.
// - check(error): called before each copy, and with the error of a callback that failed. It throws to stop everything.
export async function verifyExamples({ programs, cases, artifacts }, altered, { run, compile, check, limitMs = 60_000, workers = 3 }) {
  const observe = async (programs, artifacts, scenario, altered) => {
    try { return reading(await run({ programs, artifacts, scenario, altered }), scenario, programs); }
    catch (error) { check(error); return null; }
  };
  const readings = [], failures = [];
  for (const [at, scenario] of cases.entries()) {
    const result = await observe(programs, artifacts, scenario, false);
    // A mismatch next to an unknown row does not say that the example is wrong.
    if (!result || !result.complete) return { status: 'UNAVAILABLE', at };
    if (result.row !== undefined) failures.push({ id: scenario.id, step: scenario.actions[result.row].id, expected: scenario.expected[result.row].facts, observed: result.rows[result.row].facts });
    readings.push(result);
  }
  if (failures.length) return { status: 'FAILED', failures };
  const expires = performance.now() + limitMs, results = [];
  let compiled = [];
  if (altered.length) {
    check();
    try { compiled = await compile(altered, expires); } catch (error) { check(error); }
    if (compiled?.length !== altered.length) compiled = [];
  }
  const examine = async ({ index, program }, artifact) => {
    if (!artifact) return null;
    const late = () => performance.now() >= expires;
    const copy = programs.map((item, at) => at === index ? program : item), copied = { ...artifacts, [program.entrypoint]: artifact };
    let unknown = false;
    for (const [at, scenario] of cases.entries()) {
      if (late()) return null;
      // An example in which this rule is known not to have run cannot change.
      if (readings[at].invocations && !readings[at].invocations.some(({ entrypoint }) => entrypoint === program.entrypoint)) continue;
      const result = await observe(copy, copied, scenario, true);
      // After an error, a malformed report or a late result, no other example can prove this copy. After an unknown row, one can.
      if (!result || late()) return null;
      if (result.row !== undefined) return true;
      if (!result.complete) unknown = true;
    }
    return unknown ? null : false;
  };
  const queue = altered.entries();
  await Promise.all(Array.from({ length: workers }, async () => {
    for (const [at, copy] of queue) {
      check();
      results[at] = await examine(copy, compiled[at]);
    }
  }));
  const gaps = altered.flatMap(({ kind, rule, what, copyId }, at) => results[at] === true ? []
    : [{ kind, rule, what, checked: results[at] === false, ...(copyId !== undefined && { copyId }) }]);
  const unproved = gaps.filter(({ kind }) => kind === 'never');
  return { status: unproved.some(({ checked }) => !checked) ? 'UNAVAILABLE' : unproved.length ? 'UNPROVED' : 'PASSED', gaps };
}

// {rows, invocations, complete, row}: `row` is the first known contradiction. Null for a report that is malformed or about other actions,
// or whose outcome is not the one that its rows and the fixed facts give.
function reading(report, { actions, expected }, programs) {
  const { outcome, rows, invocations } = report ?? {};
  const fields = { KNOWN: 'facts,state,step', UNKNOWN: 'state,step' };
  if (!Array.isArray(rows) || rows.length !== actions.length || expected.length !== actions.length || rows.some((row, at) =>
    !record(row) || row.step !== actions[at].id || row.step !== expected[at].step || Object.keys(row).sort().join() !== fields[row.state]
      || row.state === 'KNOWN' && !(record(row.facts) && record(expected[at].facts)))) return null;
  if (invocations !== undefined && !(Array.isArray(invocations) && invocations.every(item =>
    actions.some(({ id }) => id === item?.step) && programs.some(({ entrypoint }) => entrypoint === item.entrypoint)))) return null;
  const unknown = rows.findIndex(({ state }) => state === 'UNKNOWN'), complete = unknown < 0;
  const row = rows.findIndex(({ state, facts }, at) => state === 'KNOWN' && ordered(facts) !== ordered(expected[at].facts));
  const [status, at] = row >= 0 ? ['FAIL', row] : complete ? ['PASS'] : ['INCONCLUSIVE', unknown];
  // Java reports a null row where Node leaves it out.
  if (outcome?.status !== status || (outcome.row ?? undefined) !== at) return null;
  return { rows, invocations, complete, ...(row >= 0 && { row }) };
}

// What a revision changes in the examples of the saved version: [{id, kept, changes}]. A new example is not listed.
// A change is {step, added: true}, {step, removed: true} or {step, part, name, before, after}. Steps are counted from 1;
// step 0 is the starting state. `before` or `after` is left out when there was or is no such value. An explicit null is a value.
export function changedExamples(saved, cases) {
  const rows = ({ initial, actions, expected }) => [{ initial }, ...actions.map(({ id, operation, args }, at) => ({ action: { id, operation }, args, facts: expected[at].facts }))];
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  const differences = (was, is, name = '') => [...new Set([...Object.keys(was), ...Object.keys(is)])].flatMap(key => {
    const [before, after] = [was[key], is[key]], path = name + key;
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
