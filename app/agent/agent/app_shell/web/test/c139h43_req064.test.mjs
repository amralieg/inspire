// REQ-064: top bar and Work column filters with one label are one state. Must-keep on the real module, must-fail on a planted stub.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as real from '../src/filters.js';

const META = {
  filters: [{ id: 'region_filter', label: 'Region', type: 'multi_select', options: ['North', 'South'] }],
  columns: { list: [{ column: 'region', label: ' region ', type: 'multi_select', options: ['North', 'South'] }], tables: {} },
};
const EMPTY = { range: {}, sel: {}, columns: { list: {}, tables: {} } };

function check(f) {
  const aliases = f.groupAliases(META);
  const bar = f.setSelection(EMPTY, 'region_filter', ['North']);
  assert.deepEqual(f.columnValuesIn(bar, null, aliases).region, ['North'], 'Work column does not read the top bar');
  const col = f.setColumnValueIn(bar, null, 'region', ['South'], aliases);
  assert.deepEqual(col.sel.region_filter, ['South'], 'top bar does not read the Work column');
  assert.deepEqual(f.columnValuesIn(f.clearColumnValuesIn(col, null, aliases), null, aliases).region, [], 'clear left a copy');
}

test('REQ-064 must-keep: the real filters share one state', () => check(real));

test('REQ-064 must-fail: two stores that never meet are caught', () => {
  const split = {
    ...real,
    groupAliases: () => ({}),
    columnValuesIn: (s) => s.columns.list,
    setColumnValueIn: (s, _t, c, v) => ({ ...s, columns: { ...s.columns, list: { ...s.columns.list, [c]: v } } }),
  };
  assert.throws(() => check(split), /Work column does not read the top bar/);
});
