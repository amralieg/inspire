import test from 'node:test'; import assert from 'node:assert/strict';
import { spec, raiseInPage } from '../walk311.mjs';
test('REQ-311 walk: the in-page raise names its failure and the spec needs both args', () => {
  assert.deepEqual(spec.needs, ['app-sp', 'schema']);
  assert.equal(typeof raiseInPage, 'function');
});
test('REQ-311 walk: a page with no dialog is FAIL, never a silent PASS', async () => {
  const page = { getByRole: () => ({ first: () => ({ waitFor: async () => { throw new Error('none'); }, innerText: async () => '' }), getByRole: () => ({ count: async () => 0 }) }), locator: () => ({ count: async () => 0 }) };
  const f = await spec.expect(page, { raised: 'raised' });
  assert.ok(f.length >= 1);
});
