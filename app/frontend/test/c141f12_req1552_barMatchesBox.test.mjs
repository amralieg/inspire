import test from 'node:test';
import assert from 'node:assert/strict';
import { runProgress } from '../src/lib/valueBulk.js';
import { valuedNowOf } from '../src/lib/runCounts.js';

test('REQ-1552: at every tick the count beside the bar equals the finished use cases the top box counts for the run the person started', () => {
  const rows = [{ id: 1, state: 'done' }, { id: 2, state: 'working' }, { id: 5, state: 'skipped' }];
  const doneIds = new Set(rows.filter((r) => r.state === 'done').map((r) => String(r.id)));
  const box = rows.map((r) => ({ id: r.id })).filter(valuedNowOf(doneIds, null, (uc) => uc.id)).length;
  const p = runProgress(rows);
  assert.equal(p.done, box);
  assert.equal(p.label, `${box} of 2 calculated`);
});
test('REQ-1552 with T-784-01: background auto rows never enter the bar count, and the box never trails the bar', () => {
  const rows = [{ id: 1, state: 'done' }, { id: 2, state: 'working' }, { id: 3, state: 'done', extra: true }, { id: 4, state: 'waiting', extra: true }, { id: 5, state: 'skipped' }];
  const doneIds = new Set(rows.filter((r) => r.state === 'done').map((r) => String(r.id)));
  const box = rows.map((r) => ({ id: r.id })).filter(valuedNowOf(doneIds, null, (uc) => uc.id)).length;
  const p = runProgress(rows);
  assert.equal(p.label, '1 of 2 calculated');
  assert.ok(box >= p.done);
});
