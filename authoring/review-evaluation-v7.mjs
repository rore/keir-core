// The edition-6 parser simplifies expressions. Check their original tokens
// before trusting a simplified result as a proof of equivalent behavior.
function totalEvaluationV7(program, scope, work) {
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

function equivalentEvaluationV7(changed, entries, originalProof, work) {
  if (!work.left || !originalProof) return false;
  try {
    const program = JSON.parse(changed.source);
    const fields = totalEvaluationV7(program, originalProof.checked.scope, work);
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

export function alteredEvaluationProgramsV7(programs, entries, semantics, names) {
  const copies = alteredEvaluationProgramsV6(programs, entries, semantics, names);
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
      const fields = scalar && !checked.steps.length && totalEvaluationV7(JSON.parse(original.source), checked.scope, work);
      proofs.set(index, fields ? { checked, fields } : null);
    }
    if (!equivalentEvaluationV7(program, entries, proofs.get(index), work)) return true;
    remaining.set(index, remaining.get(index) - 1);
    return false;
  });
}
