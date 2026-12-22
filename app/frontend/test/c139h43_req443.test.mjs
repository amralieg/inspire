// REQ-443: a bulk value run goes on in the background; Stop starts nothing new. Must-keep on the real runBulk, must-fail on a planted stub.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as real from '../src/lib/valueBulk.js';

async function stopLeavesWaitingRowsStopped(runBulk) {
  const open = new Map();
  const worker = (item) => new Promise((resolve) => open.set(item.id, () => resolve({ yearly: { total: { unit: 'USD', amount: 1 } } })));
  const ctl = new AbortController();
  let latest = [];
  const done = runBulk({ items: Array.from({ length: 6 }, (_, i) => ({ id: `U${i + 1}` })), worker, signal: ctl.signal, onUpdate: (r) => { latest = r; } });
  await new Promise((r) => setTimeout(r, 10));
  ctl.abort();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(latest.filter((r) => r.state === 'stopped').length, 2, 'Stop did not mark the waiting rows stopped');
  for (const finish of open.values()) finish();
  await done;
}

test('REQ-443 must-keep: the real run stops the waiting rows and lets the running ones finish', async () => {
  await stopLeavesWaitingRowsStopped(real.runBulk);
});

test('REQ-443 must-fail: a run that ignores Stop is caught', async () => {
  const ignoresStop = (o) => real.runBulk({ ...o, signal: undefined });
  await assert.rejects(stopLeavesWaitingRowsStopped(ignoresStop), /did not mark the waiting rows stopped/);
});
