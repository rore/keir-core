// Edition 12 extends the retained renderer without changing its earlier packets.
const readConfiguredV12 = read;
read = (program, entries) => readConfiguredV12(program, entries.map(entry =>
  entry.format === 'keir-dcm/6' ? { ...entry, format: 'keir-dcm/5' } : entry));

const configuredWordingV12 = wording;
wording = (semantics, names) => {
  const retained = configuredWordingV12(semantics, names);
  const isTextTest = node => node?.call === 'contains' || node?.call === 'matchesAny';
  const value = node => {
    if (node.if) return `${value(node.yes)} when ${flat(describe(node.if))}, otherwise ${value(node.no)}`;
    if (isTextTest(node)) return `yes when ${describe(node)}, otherwise no`;
    return retained.value(node);
  };
  function describe(node) {
    if (node.all) return { all: node.all.map(describe) };
    if (node.any) return { any: node.any.map(describe) };
    if (isTextTest(node.not)) return `not (${describe(node.not)})`;
    if (!isTextTest(node)) return retained.describe(node);
    const [text, terms, mode, ignoreCase] = node.args;
    if (node.call === 'contains') return `${value(text)} contains ${value(terms)} (case-sensitive substring)`;
    const match = mode.value === 'WHOLE_WORD' ? 'whole words'
      : mode.value === 'SUBSTRING' ? 'substrings' : `the match mode in ${value(mode)}`;
    const casing = constant(ignoreCase) ? (ignoreCase.value ? 'ignoring case' : 'case-sensitive')
      : `ignoring case when ${flat(describe(ignoreCase))}`;
    return `${value(text)} matches any term in ${value(terms)} using ${match}, ${casing}`;
  }
  return { ...retained, value, describe };
};

export function alteredTextEvaluationV12(programs, entries, semantics, names) {
  const copies = alteredEvaluationProgramsV7(programs, entries, semantics, names);
  for (const [index, program] of programs.entries()) {
    if (!entries.some(entry => entry.format === 'keir-dcm/6' && entry.model.digest === program.model)) continue;
    const { entry, event, entrypoint } = read(program, entries);
    if (event.consumer?.kind !== 'EVALUATION') continue;
    const document = JSON.parse(program.source);
    for (const [field, binding] of Object.entries(document.return.record)) {
      const declared = entry.types[event.output].fields[field];
      if ((declared.type ?? declared) !== 'Integer') continue;
      const altered = structuredClone(document);
      altered.return.record[field] = binding.cel
        ? { cel: `(${binding.cel}) == 0 ? 1 : 0` }
        : { literal: binding.literal === '0' ? '1' : '0' };
      copies.push({ kind: 'evaluation', index, program: { ...program, source: JSON.stringify(altered) },
        rule: semantics.events[entrypoint].label, what: semantics.fields[`${entrypoint}.${field}`].label });
    }
  }
  return copies;
}
