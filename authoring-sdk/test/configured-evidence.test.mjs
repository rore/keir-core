import assert from 'node:assert/strict';
import { test } from 'node:test';
import { digest } from '../identity.mjs';
import { observeHost, validInvocations, verifyProposal } from '../verification.mjs';

test('a proposal is checked only by the packet that prepared it', async () => {
  const packet = { manifestDigest: digest('current'), verifyExamples: () => assert.fail('An unverified proposal reached the examples') };
  const model = JSON.stringify({ format: 'keir-dcm/6', entrypoints: {} });
  for (const preparation of [undefined, digest('earlier')]) {
    await assert.rejects(verifyProposal(packet, { programs: [{ model: digest(model), entrypoint: 'Review' }], preparation }, [], {
      resolveDefinition: () => ({ dcmBytes: Buffer.from(model) }),
    }), { code: 'REVIEW_UNAVAILABLE', path: '/programs' });
  }
});

test('otherwise identical observations cannot stand in for another configuration', async () => {
  const expected = digest('configuration B');
  const old = digest('configuration A');
  const bindings = Object.fromEntries(['Review', 'Complete'].map(entrypoint => [entrypoint, { artifact: Buffer.from(entrypoint) }]));
  const bundle = { bindings, params: { excluded: [] }, configDigest: expected, bundleDigest: digest('same bundle'), manifestBytes: Buffer.from('{}') };
  const actions = [{ id: 'Read', operation: 'review' }, { id: 'Finish', operation: 'complete' }];
  const caseDigest = digest('same case');
  const rows = actions.map(({ id }) => ({ step: id, state: 'KNOWN', facts: { ok: true } }));
  const exact = [
    { step: 'Read', entrypoint: 'Review', configDigest: expected },
    { step: 'Finish', entrypoint: 'Complete', configDigest: expected },
  ];
  const legacy = exact.map(({ step, entrypoint }) => ({ step, entrypoint }));
  const observe = invocations => observeHost(bundle, {
    initial: {}, actions, caseDigest,
    host: { observeCase: request => {
      assert.ok(!Object.hasOwn(request, 'configDigest'));
      assert.deepEqual(request.params, bundle.params);
      request.params.excluded.push('another item');
      return { bundleDigest: bundle.bundleDigest, caseDigest, rows, invocations };
    } },
  });

  assert.equal(validInvocations({ bindings }, actions, legacy), true);
  assert.equal(validInvocations({ bindings }, actions, exact), false);
  assert.deepEqual((await observe(exact)).rows, rows);
  assert.deepEqual(bundle.params, { excluded: [] });
  await assert.rejects(observe(legacy), { code: 'INVALID_INVOCATION_EVIDENCE' });
  await assert.rejects(observe([{ ...exact[0], configDigest: old }, exact[1]]), { code: 'INVALID_INVOCATION_EVIDENCE' });
});
