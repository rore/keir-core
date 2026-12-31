import { all, any, constant, flat, not, parse, read, resolve, same, TOKEN, unquote, wording } from './programs.mjs';
import { need, Problem, record } from './shared.mjs';

// ---- Altered copies. An example that shows the rule working gives a different result for each of them.
// `never`: a refusal or an action that never happens. `always`: one that always happens.
// `condition`, `value`, `handler`: one condition, supplied value or rejection handler left out or changed.
// `evaluation`: one condition, choice or returned value of an evaluation changed.
// Another value of the same declared type, or nothing when none is certain to be valid.
function different({ literal, cel, type: given }, type, declared) {
  if (declared?.kind === 'enum') { const value = declared.values.find(item => item !== literal); return literal !== undefined && value !== undefined && { literal: value, ...(given && { type: given }) }; }
  if (type === 'String') return literal !== undefined && { literal: `${literal} (changed)` };
  return type === 'Timestamp' && cel && { cel: `(${cel}) + duration('1s')` };
}
function actionCopies(programs, entries, semantics, names) {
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

// ---- Copies of an evaluation. Each changes one condition, one choice or one returned value.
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

function allCopies(programs, entries, semantics, names) {
  const altered = actionCopies(programs, entries, semantics, names), words = wording(semantics, names);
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
      } else if (type === 'Integer') {
        add(label, copy => put(copy, binding.cel ? { cel: `(${binding.cel}) == 0 ? 1 : 0` } : { ...binding, literal: binding.literal === '0' ? '1' : '0' }));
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

// The parser simplifies expressions. Check their original tokens before trusting
// a simplified result as a proof of equivalent behavior.
function totalEvaluation(program, scope, work) {
  const { id, fields } = scope.records.input;
  const fieldsUsed = new Map(), lets = new Set(), nominalLiterals = new Map();
  const field = name => {
    const declaration = Object.hasOwn(fields, name) && fields[name];
    return declaration?.optional ? undefined : declaration?.type ?? declaration;
  };
  const declared = type => Object.hasOwn(scope.types, type) && scope.types[type];
  const nominal = type => declared(type)?.kind === 'nominal' && declared(type).base === 'String';
  const domain = type => {
    const declaration = declared(type);
    if (type === 'Boolean') return [false, true];
    return declaration?.kind === 'enum' ? declaration.values : null;
  };
  const add = (name, kind, values) => {
    const key = `${id}.${name}`;
    if (!fieldsUsed.has(key)) fieldsUsed.set(key, { kind, values: new Set() });
    for (const value of values) fieldsUsed.get(key).values.add(value);
  };
  const list = (name, member) => {
    const declaration = declared(field(name));
    if (declaration?.kind !== 'list' || !Number.isSafeInteger(declaration.maxItems) || declaration.maxItems < 0
      || member !== undefined && declaration.element !== 'String') return false;
    add(name, 'list', member === undefined ? [] : [member]);
    return true;
  };
  const inputAt = (tokens, at) => tokens[at] === 'input' && tokens[at + 1] === '.' ? tokens[at + 2] : undefined;
  const comparison = token => token === '==' || token === '!=';
  const text = token => /^(?:"[^"\\]*"|'[^'\\]*')$/u.test(token);
  const supported = binding => {
    if (Object.hasOwn(binding, 'literal')) {
      const { literal, type } = binding;
      return typeof literal === 'boolean' && (!type || type === 'Boolean')
        || typeof literal === 'string' && (!type || type === 'String' || domain(type)?.includes(literal));
    }
    if (typeof binding.cel !== 'string') return false;
    const tokens = [];
    TOKEN.lastIndex = 0;
    for (let at = 0; binding.cel.slice(at).trim(); at = TOKEN.lastIndex) {
      const match = TOKEN.exec(binding.cel);
      if (!match || tokens.length === 128 || work.left === 0) return false;
      work.left--;
      tokens.push(match[0].trimStart());
    }
    for (let at = 0; at < tokens.length; at++) {
      const token = tokens[at];
      if (token === 'size' && tokens[at + 1] === '(') {
        const [open, root, dot, name, close, comparison, zero] = tokens.slice(at + 1, at + 8);
        if (open !== '(' || root !== 'input' || dot !== '.' || close !== ')' || zero !== '0'
          || !['==', '!=', '>'].includes(comparison) || !list(name)) return false;
        at += 7;
      } else if (text(token) && tokens[at + 1] === 'in') {
        if (!list(inputAt(tokens, at + 2), unquote(token))) return false;
        at += 4;
      } else if (nominalLiterals.has(token)) {
        const literal = nominalLiterals.get(token), name = inputAt(tokens, at + 2);
        if (!comparison(tokens[at + 1]) || literal.type !== field(name)) return false;
        add(name, 'nominal', [literal.literal]);
        at += 4;
      } else if (inputAt(tokens, at)) {
        const name = tokens[at + 2], type = field(name);
        if (nominal(type)) {
          const literal = nominalLiterals.get(tokens[at + 4]);
          if (!comparison(tokens[at + 3]) || literal?.type !== type) return false;
          add(name, 'nominal', [literal.literal]);
          at += 2;
        } else {
          const values = domain(type);
          if (!values) return false;
          add(name, 'scalar', values);
        }
        at += 2;
      } else if (!lets.has(token) && !['true', 'false', '(', ')', '!', '&&', '||', '==', '!=', '?', ':'].includes(token)
        && !text(token)) return false;
    }
    return true;
  };
  for (const step of program.steps) {
    if (!step.let) return null;
    if (nominal(step.let.type) && typeof step.let.literal === 'string') nominalLiterals.set(step.id, step.let);
    else {
      if (!supported(step.let)) return null;
      lets.add(step.id);
    }
  }
  return Object.values(program.return.record).every(supported) ? fieldsUsed : null;
}

function equivalentEvaluation(changed, entries, originalProof, work) {
  if (!work.left || !originalProof) return false;
  try {
    const program = JSON.parse(changed.source);
    const fields = totalEvaluation(program, originalProof.checked.scope, work);
    if (!fields) return false;
    for (const [key, original] of originalProof.fields) {
      const current = fields.get(key);
      if (!current) fields.set(key, original);
      else for (const value of original.values) current.values.add(value);
    }
    let rows = 1;
    const domains = [];
    for (const [key, { kind, values }] of fields) {
      rows *= kind === 'list' ? 2 ** values.size + 1 : values.size + Number(kind === 'nominal');
      if (rows > 256) return false;
      const members = [...values];
      if (kind === 'list') {
        // Every named membership pattern, plus nonempty with no named member.
        const lists = members.reduce((subsets, member) => [...subsets, ...subsets.map(items => [...items, member])], [[]]);
        domains.push([key, [...lists, [Symbol('unlisted member')]]]);
      } else domains.push([key, kind === 'nominal' ? [...members, Symbol('other ID')] : members]);
    }
    const before = originalProof.checked.result, after = read(changed, entries).result;
    const keys = Object.keys(before);
    if (keys.length !== Object.keys(after).length || !keys.every(key => Object.hasOwn(after, key))) return false;
    const values = new Map();
    function evaluate(node) {
      if (work.left === 0) throw new Error('Evaluation proof limit');
      work.left--;
      if (Object.hasOwn(node, 'value')) return node.value;
      if (node.field && values.has(node.field)) return values.get(node.field);
      if (node.number === '0') return 0;
      // Only the distinction between zero and a positive size is needed.
      if (node.call === 'size' && values.has(node.args[0].field)) return Number(values.get(node.args[0].field).length > 0);
      if (node.if) return evaluate(evaluate(node.if) ? node.yes : node.no);
      if (node.all) return node.all.every(evaluate);
      if (node.any) return node.any.some(evaluate);
      if (node.not) return !evaluate(node.not);
      if (node.op === '==') return evaluate(node.args[0]) === evaluate(node.args[1]);
      if (node.op === '!=') return evaluate(node.args[0]) !== evaluate(node.args[1]);
      if (node.op === '>') return evaluate(node.args[0]) > evaluate(node.args[1]);
      if (node.op === 'in') return evaluate(node.args[1]).includes(evaluate(node.args[0]));
      throw new Error('Unsupported evaluation proof expression');
    }
    function equalAt(index) {
      if (index === domains.length) return keys.every(key => evaluate(before[key]) === evaluate(after[key]));
      const [key, domain] = domains[index];
      return domain.every(value => { values.set(key, value); return equalAt(index + 1); });
    }
    return equalAt(0);
  } catch {
    return false;
  }
}

// Leaves out copies that provably behave the same as the original.
function distinctCopies(programs, entries, semantics, names) {
  const copies = allCopies(programs, entries, semantics, names);
  const proofs = new Map(), remaining = new Map(), work = { left: 65_536 };
  for (const { kind, index } of copies) {
    if (kind === 'evaluation') remaining.set(index, (remaining.get(index) ?? 0) + 1);
  }
  return copies.filter(({ kind, index, program }) => {
    if (kind !== 'evaluation' || remaining.get(index) < 2 || !work.left) return true;
    if (!proofs.has(index)) {
      const original = programs[index], checked = read(original, entries);
      const outputs = Object.values(checked.entry.types[checked.event.output].fields);
      const scalar = outputs.every(declaration => {
        const type = declaration.type ?? declaration;
        return !declaration.optional && (['Boolean', 'String'].includes(type) || checked.scope.types[type]?.kind === 'enum');
      });
      const fields = scalar && !checked.steps.length && totalEvaluation(JSON.parse(original.source), checked.scope, work);
      proofs.set(index, fields ? { checked, fields } : null);
    }
    if (!equivalentEvaluation(program, entries, proofs.get(index), work)) return true;
    remaining.set(index, remaining.get(index) - 1);
    return false;
  });
}

// Returns the altered copies. `params` are the resolved settings: membership in an empty list is always false,
// so a copy that only replaces it with that answer cannot be told apart and is left out.
export function alteredPrograms(programs, entries, semantics, names, params) {
  const copies = distinctCopies(programs, entries, semantics, names);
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
}

function emptyMembershipCopies(program, entries, params) {
  const replacements = new Set();
  const entry = entries.find(item => item.model.digest === program.model && Object.hasOwn(item.entrypoints, program.entrypoint));
  const hook = entry?.entrypoints[program.entrypoint];
  if (entry?.params === undefined || hook.consumer.kind !== 'EVALUATION') return replacements;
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
