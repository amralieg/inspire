import test from 'node:test';
import assert from 'node:assert/strict';
import { capTables, hitRowsOf } from '../src/lib/columnHits.js';

const rows = (n) => Array.from({ length: n }, (_, i) => ({ table: `main.s.t${String(i).padStart(3, '0')}`, column: 'brand', data_type: 'STRING' }));

test('a search over 55 tables shows the columns of the first 40 and says so', () => {
  const got = capTables(rows(55));
  assert.equal(got.capped, true);
  assert.equal(got.tablesTotal, 55);
  assert.equal(new Set(got.rows.map((r) => r.table)).size, 40);
  assert.equal(hitRowsOf(got.rows, 'brand').length, 40);
});

test('a search over 40 tables or fewer is not capped', () => {
  const got = capTables(rows(40));
  assert.equal(got.capped, false);
  assert.equal(got.rows.length, 40);
});
