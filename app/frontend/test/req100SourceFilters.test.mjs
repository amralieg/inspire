import test from 'node:test';
import assert from 'node:assert/strict';
import { sourceFilterCounts } from '../src/lib/tableScope.js';

const scope = {
  'main.sales.orders': { columns: ['id', 'region'], rows: [{ column: 'region', op: 'in', values: ['EU'] }, { column: 'id', op: 'gt', values: ['5'] }] },
  'main.sales.items': { columns: [], rows: [{ column: 'sku', op: 'in', values: ['a'] }] },
  'other.hr.staff': { columns: ['name'], rows: [] },
  use_case_label: 'x',
};

test('each source reports the column and row filters of the tables inside it', () => {
  const got = sourceFilterCounts(['main', 'main.sales.orders', 'other.hr', 'lab.raw.t'], scope);
  assert.deepEqual(got.map((r) => [r.source, r.columnTables, r.rowFilters]), [
    ['main', 1, 3], ['main.sales.orders', 1, 2], ['other.hr', 1, 0], ['lab.raw.t', 0, 0],
  ]);
});

test('a source with no saved filters still gets a row', () => {
  assert.equal(sourceFilterCounts(['a.b.c'], undefined).length, 1);
});
