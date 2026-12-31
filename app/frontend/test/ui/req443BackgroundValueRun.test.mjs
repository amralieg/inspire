// REQ-443: a bulk value run goes on in the background with a bar "n of N calculated"; Stop ends the waiting rows and lets the ones in flight finish.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runBulk, runProgress } from '../../src/lib/valueBulk.js';

test('REQ-443: Stop starts nothing new, marks the waiting rows stopped, and the bar counts the finished ones', async () => {
  const open = new Map();
  const worker = (item) => new Promise((resolve) => open.set(item.id, () => resolve({ yearly: { total: { unit: 'USD', amount: 1000000 } } })));
  const ctl = new AbortController();
  let latest = [];
  const items = Array.from({ length: 6 }, (_, i) => ({ id: `U${i + 1}` }));
  const done = runBulk({ items, worker, signal: ctl.signal, onUpdate: (r) => { latest = r; } });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(open.size, 4, 'four in flight');
  ctl.abort();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(latest.filter((r) => r.state === 'stopped').length, 2);
  for (const finish of open.values()) finish();
  const rows = await done;
  assert.equal(rows.filter((r) => r.state === 'done').length, 4);
  const bar = runProgress(rows.filter((r) => r.state !== 'stopped'));
  assert.equal(bar.label, '4 of 4 calculated');
  assert.equal(bar.totals[0].unit, 'USD');
});

test('REQ-443 (must-keep): the bar counts only finished rows of the run, skipped rows are not counted', () => {
  const p = runProgress([{ id: 'A', state: 'done', yearly: { total: { unit: 'USD', amount: 5 } } }, { id: 'B', state: 'working' }, { id: 'C', state: 'skipped' }]);
  assert.equal(p.label, '1 of 2 calculated');
});
