import test from 'node:test'; import assert from 'node:assert/strict';
import { waitNextEnabled, pollUntil, PRODUCT_BOUND_MS, LAUNCH_MAX_MS } from '../journeyWait.mjs';
// C79-JOURNEY-RED: fake clock, so the test runs in milliseconds
const clock = () => { let t = 0; return { now: () => t, sleep: async (ms) => { t += ms; } }; };

test('Next that enables after the product bound is waited for (gcp W04 stayed off past 6 min)', async () => {
  const c = clock(); let again = 0; let off = true;
  const ok = await waitNextEnabled({ ...c, disabled: async () => off, checkAgainVisible: async () => true, pressCheckAgain: async () => { again++; off = false; } });
  assert.equal(ok, true); assert.equal(again, 1); assert.ok(c.now() >= PRODUCT_BOUND_MS);
});
test('Check again is not pressed while the product is still inside its bound', async () => {
  const c = clock(); let again = 0;
  const ok = await waitNextEnabled({ ...c, disabled: async () => c.now() < 100000, checkAgainVisible: async () => true, pressCheckAgain: async () => { again++; } });
  assert.equal(ok, true); assert.equal(again, 0);
});
test('Next that never enables still fails: the check is not weakened', async () => {
  const c = clock();
  assert.equal(await waitNextEnabled({ ...c, disabled: async () => true, checkAgainVisible: async () => false, pressCheckAgain: async () => {} }), false);
});
test('the launch wait outlasts the 6 min launch_pending bound (adp W09 gave up at 3 min)', async () => {
  const c = clock();
  assert.equal(await pollUntil(async () => c.now() >= 300000, { ...c, maxMs: LAUNCH_MAX_MS }), true);
  assert.ok(LAUNCH_MAX_MS > PRODUCT_BOUND_MS);
});
