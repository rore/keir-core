// Joins the checker's modules into one self-contained file, so the SDK can verify every byte before it runs any of them.
// Each module keeps its own scope. Only its exports are visible to the modules after it, so exported names must be unique.
import { readFileSync } from 'node:fs';

const modules = ['./shared.mjs', '../authoring-sdk/collection-fields.mjs', './host-semantics.mjs', './candidate.mjs',
  './programs.mjs', './altered-copies.mjs', './review.mjs', './examples.mjs', './links.mjs'];
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

const api = ['alteredPrograms', 'changedExamples', 'correctsOnly', 'prepareCandidateTool', 'readCandidate', 'readHostSemantics', 'replacesOnly',
  'reviewDependencies', 'reviewPrograms', 'undescribedUse', 'validView', 'verifyExamples'];

export function bundleChecker() {
  const seen = new Set();
  const parts = modules.map(path => {
    const names = [];
    const body = read(path).replace(/^import \{[^}]*\} from '\.[^']*';\n/gm, '')
      .replace(/^export ((?:async function|function|const|class) (\w+))/gm, (_, declaration, name) => { names.push(name); return declaration; });
    if (/^(?:import|export)\b/m.test(body)) throw new Error(`${path} has an import or export the bundle does not support`);
    for (const name of names) { if (seen.has(name)) throw new Error(`${name} is exported twice`); seen.add(name); }
    return `const { ${names.join(', ')} } = (() => {\n${body}return { ${names.join(', ')} };\n})();\n`;
  });
  return Buffer.from(`${parts.join('\n')}\nexport { ${api.join(', ')} };\n`);
}

// Every file the assistant's guide consists of.
export const packetFiles = () => ({
  'instructions.md': Buffer.from(read('./instructions/instructions.md')),
  'language.md': Buffer.from(read('./instructions/language.md')),
  'checker.mjs': bundleChecker(),
});
