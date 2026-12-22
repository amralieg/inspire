import test from 'node:test';
import assert from 'node:assert/strict';
import { overdueFirst } from '../src/records.js';

const today = '2026-10-27';
const rows = [{ k: 1, _inspire_due: '2026-10-30' }, { k: 2, _inspire_due: '2026-10-20' }, { k: 3 }, { k: 4, _inspire_due: '2026-10-01', _inspire_status: 'In progress' }, { k: 5, _inspire_due: '2026-10-01', _inspire_status: 'Done' }];
const dueFirst = (out) => out.rows.slice(0, 2).map((r) => r.k).join() === '2,4' && out.late === 2;
const planted = (list) => ({ rows: list, late: 0 });

test('REQ-058 planted: a list left in arrival order fails the due-first check', () => {
  assert.equal(dueFirst(planted(rows)), false);
});

test('REQ-058 real: overdue open records come first, in arrival order, whatever the tab list', () => {
  assert.equal(dueFirst(overdueFirst(rows, today)), true);
  assert.deepEqual(overdueFirst(rows, today).rows.map((r) => r.k), [2, 4, 1, 3, 5]);
  const tabSubset = rows.filter((r) => r.k !== 2);
  assert.deepEqual(overdueFirst(tabSubset, today).rows.map((r) => r.k), [4, 1, 3, 5]);
});
