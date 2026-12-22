import test from 'node:test';
import assert from 'node:assert/strict';
import { runBulk, VALUE_BULK_WORKERS } from '../src/lib/valueBulk.js';

async function peakOf(options) {
  let inFlight = 0;
  let peak = 0;
  const worker = () => new Promise((resolve) => { inFlight += 1; peak = Math.max(peak, inFlight); setTimeout(() => { inFlight -= 1; resolve({ yearly: 1 }); }, 5); });
  await runBulk({ items: [1, 2, 3, 4, 5, 6].map((id) => ({ id })), worker, ...options });
  return peak;
}

test('REQ-441a must-keep: the real bulk run keeps four workers in flight by default', async () => {
  assert.equal(VALUE_BULK_WORKERS, 4);
  assert.equal(await peakOf({}), 4);
});

test('REQ-441a must-fail: a planted serial run (one worker) is caught by the same check', async () => {
  await assert.rejects(async () => assert.equal(await peakOf({ concurrency: 1 }), 4));
});
