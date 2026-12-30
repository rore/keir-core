import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fromBinary, toBinary } from '@bufbuild/protobuf';
import { CheckedExprSchema } from '@bufbuild/cel-spec/cel/expr/checked_pb.js';
import { bindModel, invokeProgram, prepareProgram, validTextMatchSettings } from '../src/index.js';
import { canonicalBytes } from '../src/canonical.js';
import { normalizeNfc } from '../src/review-text.js';

const file = name => readFileSync(new URL(`../../conformance/keir-6/${name}`, import.meta.url));
const artifact = file('text-artifact.json');
const { boundModel } = bindModel(file('text-dcm.json'), {});
const context = { bindings: {}, deadline: { clock: { nowMs: () => 0 }, expiresAtMs: 1000 },
  requestKey: {}, event: { id: 'request', source: 'item' } };

test('the compiled text artifact matches the shared Unicode and bounds cases', async () => {
  for (const row of JSON.parse(file('text-cases.json'))) {
    const { id, text, needle, repeat, terms, mode, ignoreCase } = row;
    const { prepared, diagnostic } = prepareProgram(artifact, boundModel, { terms, mode, ignoreCase });
    assert.equal(diagnostic, null, id);
    const result = await invokeProgram(prepared, { text: text.repeat(repeat ?? 1), needle }, context);
    assert.deepEqual(result.effects, [], id);
    if (row.error) assert.equal(result.error?.code, row.error, id);
    else {
      assert.equal(result.classification, 'COMPLETED', id);
      assert.deepEqual(result.result, { literal: row.literal, match: row.match }, id);
    }
  }
});

test('settings can validate every criterion before touching records', () => {
  assert.equal(validTextMatchSettings(['cafe\u0301'], 'WHOLE_WORD', true), true);
  assert.equal(validTextMatchSettings(['proposal', '\u3000'], 'SUBSTRING', false), false);
  assert.equal(validTextMatchSettings(['two words'], 'WHOLE_WORD', false), false);
  assert.equal(validTextMatchSettings(['two words'], 'SUBSTRING', false), true);
  assert.equal(validTextMatchSettings([], 'REGEX', false), false);
});

test('text artifact admission verifies producer, overload and aggregate charge', () => {
  const params = { terms: [], mode: 'WHOLE_WORD', ignoreCase: false };
  const document = JSON.parse(artifact);
  const admit = value => prepareProgram(canonicalBytes(value), boundModel, params).diagnostic?.code;
  assert.equal(admit({ ...document, compiler: 'keir-compiler-java/0.7.0' }), 'PIN_MISMATCH');
  const checked = fromBinary(CheckedExprSchema, Buffer.from(document.expressions.e0.checked, 'base64'));
  const reference = checked.referenceMap[String(checked.expr.id)];
  reference.overloadId = ['keir_text_contains'];
  const forged = structuredClone(document);
  forged.expressions.e0.checked = Buffer.from(toBinary(CheckedExprSchema, checked)).toString('base64');
  assert.equal(admit(forged), 'ARTIFACT_INVALID');
  document.expressions.e1.checked = document.expressions.e0.checked;
  assert.equal(admit(document), undefined);
  document.expressions.e2.checked = document.expressions.e0.checked;
  assert.equal(admit(document), 'BUDGET_EXCEEDED');
});

test('pinned Unicode NFC passes the complete normalization corpus', { skip: !process.env.KEIR_UNICODE_NORMALIZATION_TEST }, () => {
  let count = 0;
  for (const line of readFileSync(process.env.KEIR_UNICODE_NORMALIZATION_TEST, 'utf8').split(/\r?\n/)) {
    const row = line.split('#', 1)[0].trim();
    if (!row || row.startsWith('@')) continue;
    const [a, b, c, d, e] = row.split(';').slice(0, 5)
      .map(field => String.fromCodePoint(...field.trim().split(/ +/).map(point => parseInt(point, 16))));
    for (const [input, expected] of [[a, b], [b, b], [c, b], [d, d], [e, d]]) assert.equal(normalizeNfc(input), expected, row);
    count++;
  }
  assert.equal(count, 19_074);
});
