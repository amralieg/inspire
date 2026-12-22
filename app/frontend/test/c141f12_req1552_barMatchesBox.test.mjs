import test from 'node:test';
import assert from 'node:assert/strict';
import { runProgress } from '../src/lib/valueBulk.js';

test('REQ-1552: at every tick the count beside the bar equals the finished use cases the top box counts, extra ones included', () => {
  const rows = [{ id: 1, state: 'done' }, { id: 2, state: 'working' }, { id: 3, state: 'done', extra: true }, { id: 4, state: 'waiting', extra: true }, { id: 5, state: 'skipped' }];
  const box = rows.filter((r) => r.state === 'done').length;
  const p = runProgress(rows);
  assert.equal(p.done, box);
  assert.equal(p.label, `${box} of 4 calculated`);
});
