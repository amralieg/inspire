// REQ-593b, REQ-593d, REQ-594i, REQ-AUD-01, REQ-AUD-03: a one-row walk records the served asset names so the hash can be compared with the build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { servedAssets } from '../rowwalk.mjs';

test('servedAssets returns the file name of every script and stylesheet the page loads', async () => {
  const els = [{ src: 'https://app.example/assets/index-AAA.js' }, { href: 'https://app.example/assets/index-BBB.css' }];
  const page = { evaluate: async (fn) => { globalThis.document = { querySelectorAll: () => els }; try { return fn(); } finally { delete globalThis.document; } } };
  assert.deepEqual(await servedAssets(page), ['index-AAA.js', 'index-BBB.css']);
});

// REQ-466 REQ-503 (c112wb0r1): the read-only demo Review saves nothing, so a walk that presses the final Generate button and waits for a
// downloaded file must open a real session (spec.needs has 'session'); on the demo it times out waiting for Download buttons (runs 910027189949461, 107821177492700).
test('walks that press Generate and wait for a Download need a real session, not the read-only demo', async () => {
  for (const f of ['walk466.mjs', 'walk503.mjs']) {
    const { spec } = await import(`../${f}`);
    assert.ok((spec.needs || []).includes('session'), `${f} must need --session`);
    assert.equal(spec.route({ session: '123' }), '/#/review/123', `${f} must open the real session`);
  }
});
