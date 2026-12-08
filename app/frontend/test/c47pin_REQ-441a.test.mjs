// REQ-441a (pin): a bulk value run calculates use cases in parallel with four workers to start.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VALUE_BULK_WORKERS, runBulk } from '../src/lib/valueBulk.js';

test('REQ-441a: the default is four workers; six use cases start four at once, never more, and the rest follow', async () => {
  assert.equal(VALUE_BULK_WORKERS, 4);
  let inFlight = 0;
  let peak = 0;
  let startedBeforeFirstEnds = 0;
  let firstEnded = false;
  const gates = [];
  const worker = (item) => new Promise((resolve) => {
    inFlight += 1; peak = Math.max(peak, inFlight);
    if (!firstEnded) startedBeforeFirstEnds += 1;
    gates.push(() => { inFlight -= 1; firstEnded = true; resolve({ yearly: { amount: 1 } }); });
    void item;
  });
  const items = Array.from({ length: 6 }, (_, i) => ({ id: `U${i}` }));
  const run = runBulk({ items, worker });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(startedBeforeFirstEnds, 4, 'four start together');
  while (gates.length) { gates.shift()(); await new Promise((r) => setTimeout(r, 5)); }
  const rows = await run;
  assert.equal(peak, 4);
  assert.deepEqual(rows.map((r) => r.state), Array(6).fill('done'));
});
