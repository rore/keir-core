import data from './unicode-15.1.json' with { type: 'json' };

const decomposition = new Map(data.decomposition);
const composition = new Map(data.composition.map(([left, right, point]) => [pair(left, right), point]));
const fold = new Map(data.fold);
const hangul = 0xac00, leading = 0x1100, vowel = 0x1161, trailing = 0x11a7;

function pair(left, right) {
  return left * 0x110000 + right;
}

function property(ranges, point) {
  let lo = 0, hi = ranges.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    const [first, last, value = 1] = ranges[mid];
    if (point < first) hi = mid;
    else if (point > last) lo = mid + 1;
    else return value;
  }
  return 0;
}

function compose(left, right) {
  if (left >= leading && left < leading + 19 && right >= vowel && right < vowel + 21)
    return hangul + ((left - leading) * 21 + right - vowel) * 28;
  if (left >= hangul && left < hangul + 11172 && (left - hangul) % 28 === 0
      && right > trailing && right < trailing + 28) return left + right - trailing;
  return composition.get(pair(left, right));
}

export function normalizeNfc(text) {
  const points = [], classes = [];
  function append(point) {
    const offset = point - hangul;
    if (offset >= 0 && offset < 11172) {
      append(leading + Math.floor(offset / 588));
      append(vowel + Math.floor(offset % 588 / 28));
      if (offset % 28) append(trailing + offset % 28);
      return;
    }
    const mapping = decomposition.get(point);
    if (mapping) {
      for (const part of mapping) append(part);
      return;
    }
    const rank = property(data.combining, point);
    let index = points.length;
    while (rank && index > 0 && classes[index - 1] > rank) index--;
    points.splice(index, 0, point);
    classes.splice(index, 0, rank);
  }
  for (const char of text) append(char.codePointAt(0));
  const output = [];
  let starter = -1, previousRank = 0;
  for (const [index, point] of points.entries()) {
    const rank = classes[index];
    const combined = starter >= 0 && (previousRank === 0 || previousRank < rank)
      ? compose(output[starter], point) : undefined;
    if (combined !== undefined) {
      output[starter] = combined;
    } else {
      if (rank === 0) starter = output.length;
      output.push(point);
      previousRank = rank;
    }
  }
  return output.map(point => String.fromCodePoint(point)).join('');
}

function bounded(text, limit) {
  if (typeof text !== 'string' || !text.isWellFormed() || Buffer.byteLength(text) > limit)
    throw new TypeError('Invalid text operand.');
  return text;
}

function transformed(text, ignoreCase) {
  const nfc = bounded(normalizeNfc(bounded(text, 256)), 1024);
  if (!ignoreCase) return nfc;
  const folded = Array.from(nfc, char => {
    const mapping = fold.get(char.codePointAt(0));
    return mapping ? String.fromCodePoint(...mapping) : char;
  }).join('');
  return bounded(normalizeNfc(bounded(folded, 1024)), 1024);
}

function words(text) {
  const result = new Set();
  let word = '', hasLetterOrNumber = false;
  for (const char of text) {
    const kind = property(data.word, char.codePointAt(0));
    if (kind) {
      word += char;
      hasLetterOrNumber ||= kind === 2;
    } else {
      if (hasLetterOrNumber) result.add(word);
      word = '';
      hasLetterOrNumber = false;
    }
  }
  if (hasLetterOrNumber) result.add(word);
  return result;
}

function term(text, ignoreCase) {
  const value = transformed(text, ignoreCase);
  if (!Array.from(value).some(char => !property(data.whiteSpace, char.codePointAt(0))))
    throw new TypeError('Invalid search term.');
  return value;
}

export function contains(text, needle) {
  return transformed(text, false).includes(term(needle, false));
}

function matchTerms(terms, mode, ignoreCase) {
  if (!Array.isArray(terms) || terms.length > 16 || !['WHOLE_WORD', 'SUBSTRING'].includes(mode)
      || typeof ignoreCase !== 'boolean') throw new TypeError('Invalid text match settings.');
  const whole = mode === 'WHOLE_WORD';
  return Array.from(terms, needle => {
    const value = term(needle, ignoreCase);
    if (whole && !words(value).has(value)) throw new TypeError('Invalid search term.');
    return value;
  });
}

export function validTextMatchSettings(terms, mode, ignoreCase) {
  try { matchTerms(terms, mode, ignoreCase); return true; }
  catch { return false; }
}

export function matchesAny(text, terms, mode, ignoreCase) {
  const needles = matchTerms(terms, mode, ignoreCase);
  const value = transformed(text, ignoreCase);
  const tokens = mode === 'WHOLE_WORD' ? words(value) : null;
  return needles.some(needle => tokens ? tokens.has(needle) : value.includes(needle));
}
