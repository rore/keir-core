import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [directory, output] = process.argv.slice(2);
if (!directory || !output) {
  throw new Error('Usage: node scripts/generate-unicode-data.mjs <extracted UCD 15.1.0 directory> <output JSON>');
}

const read = name => readFileSync(join(directory, name), 'utf8');
const records = name => read(name).split(/\r?\n/)
  .map(line => line.split('#', 1)[0].trim()).filter(Boolean);
const hex = value => Number.parseInt(value, 16);
const sequence = value => value.split(' ').map(hex);
const range = value => {
  const [first, last = first] = value.split('..');
  return [hex(first), hex(last)];
};
const propertyRanges = (name, property) => records(name)
  .map(line => line.split(';').map(field => field.trim()))
  .filter(([, field]) => field === property)
  .map(([value]) => range(value));

if (!read('ReadMe.txt').includes('Version 15.1.0 of the Unicode Standard')) {
  throw new Error('Expected Unicode Character Database 15.1.0.');
}

const excluded = new Set();
for (const [first, last] of propertyRanges('DerivedNormalizationProps.txt', 'Full_Composition_Exclusion')) {
  for (let point = first; point <= last; point++) excluded.add(point);
}

const combining = [];
const decomposition = [];
const composition = [];
const word = [];
let rangeStart = null;
for (const row of records('UnicodeData.txt')) {
  const [value, name, generalCategory, canonicalClass, , mapping] = row.split(';');
  const point = hex(value);
  if (name.endsWith(', First>')) {
    rangeStart = point;
    continue;
  }
  const first = rangeStart ?? point;
  rangeStart = null;
  const category = generalCategory[0];
  const wordClass = category === 'L' || category === 'N' ? 2 : category === 'M' || point === 0x5f ? 1 : 0;
  if (wordClass) {
    const previous = word.at(-1);
    if (previous?.[2] === wordClass && previous[1] + 1 === first) previous[1] = point;
    else word.push([first, point, wordClass]);
  }
  if (canonicalClass !== '0') combining.push([first, point, Number(canonicalClass)]);
  if (mapping && !mapping.startsWith('<')) {
    const points = sequence(mapping);
    decomposition.push([point, points]);
    if (points.length === 2 && !excluded.has(point)) composition.push([...points, point]);
  }
}

const fold = records('CaseFolding.txt').flatMap(line => {
  const [point, status, mapping] = line.split(';').map(field => field.trim());
  return status === 'C' || status === 'F' ? [[hex(point), sequence(mapping)]] : [];
});
const whiteSpace = propertyRanges('PropList.txt', 'White_Space');
writeFileSync(output, JSON.stringify({ version: '15.1.0', combining, decomposition, composition, word, fold, whiteSpace }) + '\n');
