import test from 'node:test';
import assert from 'node:assert/strict';
import { filterColumnNames, filterRows } from '../src/lib/dataFilterRows.js';

test('REQ-171: the use case page rows and the Excel filter columns come from the same filters', () => {
  const ucs = [
    { data_filters: [{ column: 'status', text: 'closed' }, { column: 'region', text: 'north' }] },
    { data_filters: [{ column: 'status', text: 'paid' }, null, { text: 'no column' }] },
    {},
  ];
  assert.deepEqual(filterRows(ucs[0]).map((f) => f.column), ['status', 'region']);
  assert.deepEqual(filterRows(ucs[1]).map((f) => f.column), ['status']);
  assert.deepEqual(filterRows(ucs[2]), []);
  assert.deepEqual(filterColumnNames(ucs), ['status', 'region']);
  assert.deepEqual(filterColumnNames(null), []);
});
