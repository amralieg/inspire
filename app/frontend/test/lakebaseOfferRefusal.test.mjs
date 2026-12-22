import test from 'node:test';
import assert from 'node:assert/strict';
import { lakebaseOfferFor } from '../src/lib/implementWizard.js';

test('REQ-1279: the Lakebase availability probe never opens Permission Required and a refusal leaves an unknown offer', async () => {
  const calls = [];
  const apiFetch = async (url, opts = {}) => {
    calls.push({ url, raise: opts.raise });
    if (opts.raise !== false) throw Object.assign(new Error('User does not have SELECT'), { dialog: true });
    throw Object.assign(new Error('User does not have SELECT'), { status: 403 });
  };
  const first = await lakebaseOfferFor(apiFetch, 'main.s.orders');
  const second = await lakebaseOfferFor(apiFetch, 'main.s.orders');
  assert.equal(first.state, 'unknown');
  assert.deepEqual(second, first);
  assert.ok(calls.every((c) => c.raise === false && c.url.includes('/implement/lakebase?catalog_check=1&tables=main.s.orders')));
});
