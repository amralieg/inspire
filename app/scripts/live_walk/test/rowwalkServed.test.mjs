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

// REQ-466 REQ-503 (c112wb0r2): runs 38872408713435 and 382375379683069 failed on the walkers' own stale or racy checks.
test('walk466 does not drop the kept Score and Priority columns and its floor matches the decided default Excel', async () => {
  const m = await import('../walk466.mjs');
  for (const kept of ['Score', 'Priority', 'Value (USD)']) assert.ok(!m.DROPPED.map((d) => d.toLowerCase()).includes(kept.toLowerCase()), `${kept} is a kept column`);
  assert.ok(m.MIN_HEADERS <= 17);
});
test('walk503 waits for every picked file before it counts the Download buttons', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../walk503.mjs', import.meta.url), 'utf8'), /a\.files >= n0/);
});
