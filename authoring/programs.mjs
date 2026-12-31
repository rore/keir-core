// Describes what programs do, from their source and the host's declarations. It never reads the assistant's own text.
// Anything it cannot describe exactly is a problem, not a guess.
import { need, Problem, record } from './shared.mjs';

export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---- Expressions. The compiler has already checked the source, so this accepts only the closed Keir forms.
export const TOKEN = /\s*(?:(\d+)|([A-Za-z_][A-Za-z0-9_]*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(&&|\|\||[=!<>]=|[-+*/<>!?:.,()]))/y;
const ESCAPES = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"', '`': '`', '?': '?' };
export const unquote = raw => raw.slice(1, -1).replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, code) => {
  if (code.length === 5) return String.fromCharCode(parseInt(code.slice(1), 16));
  need(Object.hasOwn(ESCAPES, code), '', 'a supported text escape');
  return ESCAPES[code];
});
// Also lists, on request, each part of an "and" or "or", and each result a choice can end in with the tests that lead to it.
// Both carry their place in the source.
export function parse(source, parts = [], ends = []) {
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
export const constant = node => typeof node.value === 'boolean';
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
export const all = parts => join('all', parts, false);
export const any = parts => join('any', parts, true);
export function not(node) {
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
export function equals(node, text) {
  if (typeof node.value === 'string') return { value: node.value === text };
  if (node.if) return any([all([node.if, equals(node.yes, text)]), all([not(node.if), equals(node.no, text)])]);
  return { op: '==', args: [node, { value: text }] };
}
// The value once the test is known to be true.
export function assume(node, test) {
  if (!node.if) return node;
  const facts = test.all ?? [test], holds = item => (item.all ?? [item]).every(part => facts.some(fact => same(fact, part)));
  if (holds(node.if)) return assume(node.yes, test);
  if (holds(not(node.if)) || (node.if.all ?? []).some(part => holds(not(part)))) return assume(node.no, test);
  return { ...node, yes: assume(node.yes, test), no: assume(node.no, test) };
}

export function resolve(node, scope) {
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
export const quote = text => text === '' ? 'empty text' : `“${text}”`;
const ROUNDING = { UNNECESSARY: 'only when that is already exact', DOWN: 'toward zero', FLOOR: 'down', CEILING: 'up',
  HALF_UP: 'to the nearest, and a half away from zero', HALF_EVEN: 'to the nearest, and a half to the even digit' };
const isTextTest = node => node?.call === 'contains' || node?.call === 'matchesAny';
const isTime = node => node.type === 'Timestamp' || node.call === 'timestamp' || node.op === '+' && node.args[1].call === 'duration' || !!node.if && isTime(node.yes);
// `names` holds the host's display names for exact IDs, such as {UserId: {u7: 'Sam'}}.
export function wording(semantics, names = {}) {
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
    if (isTextTest(node)) return `yes when ${condition(node)}, otherwise no`;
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
    if (node.call === 'contains') return `${value(node.args[0])} contains ${value(node.args[1])} (case-sensitive substring)`;
    if (node.call === 'matchesAny') {
      const [text, terms, mode, ignoreCase] = node.args;
      const match = mode.value === 'WHOLE_WORD' ? 'whole words' : mode.value === 'SUBSTRING' ? 'substrings' : `the match mode in ${value(mode)}`;
      const casing = constant(ignoreCase) ? (ignoreCase.value ? 'ignoring case' : 'case-sensitive') : `ignoring case when ${sentence(ignoreCase)}`;
      return `${value(text)} matches any term in ${value(terms)} using ${match}, ${casing}`;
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
export const flat = when => typeof when === 'string' ? when
  : (when.all ?? when.any).map(part => typeof part === 'string' ? part : `(${flat(part)})`).join(when.all ? ' and ' : ' or ');

// ---- One program.
const fieldsUsed = (node, found = new Set()) => {
  if (Array.isArray(node)) node.forEach(item => fieldsUsed(item, found));
  else if (record(node)) { if (typeof node.field === 'string') found.add(node.field); Object.values(node).forEach(item => fieldsUsed(item, found)); }
  return found;
};
export function read({ model, entrypoint, source }, entries) {
  const entry = entries.find(item => item.model?.digest === model && Object.hasOwn(item.entrypoints ?? {}, entrypoint));
  need(entry, '/entrypoint', 'an event in the current catalog');
  const program = typeof source === 'string' ? JSON.parse(source) : source;
  const scope = { values: {}, records: { input: { id: entrypoint, fields: entry.types?.[entry.entrypoints[entrypoint].input]?.fields },
    ...(entry.params !== undefined && { params: { id: `${entrypoint}.params`, fields: entry.types?.[entry.params]?.fields } }) }, types: entry.types }, steps = [], uses = new Set([entrypoint]);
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
