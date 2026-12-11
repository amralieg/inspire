import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearColumnValuesIn, columnValuesIn, groupAliases, setColumnValueIn, setSelection } from '../src/filters.js';

// REQ-064: the top bar filter and the Work column filter with the same label are one state.
const META = {
  filters: [{ id: 'region_filter', label: 'Region', type: 'multi_select', options: ['North', 'South'] }],
  columns: { list: [{ column: 'region', label: ' region ', type: 'multi_select', options: ['North', 'South'] }], tables: {} },
};
const EMPTY = { range: {}, sel: {}, columns: { list: {}, tables: {} } };

test('top bar choice shows in the Work column filter, and the Work column choice shows in the top bar', () => {
  const aliases = groupAliases(META);
  const fromBar = setSelection(EMPTY, 'region_filter', ['North']);
  assert.deepEqual(columnValuesIn(fromBar, null, aliases).region, ['North'], 'Work column reads the top bar selection');
  const fromColumn = setColumnValueIn(fromBar, null, 'region', ['South'], aliases);
  assert.deepEqual(fromColumn.sel.region_filter, ['South'], 'top bar reads the Work column selection');
  assert.deepEqual(columnValuesIn(fromColumn, null, aliases).region, ['South'], 'both agree');
  assert.deepEqual(fromColumn.columns.list, {}, 'no second copy is kept on the column');
  const cleared = clearColumnValuesIn(fromColumn, null, aliases);
  assert.deepEqual(columnValuesIn(cleared, null, aliases).region, [], 'clearing the Work column clears the top bar');
});

// REQ-064: the same label on two Work tables (no top bar filter) is also one state, whatever the case or spacing of the label.
test('two Work tables with the same label share one choice, and clearing one clears the other', () => {
  const meta = {
    filters: [],
    columns: { list: [], tables: {
      orders: [{ column: 'region', label: 'Region', type: 'multi_select', options: ['North', 'South'] }],
      stores: [{ column: 'area', label: ' region ', type: 'multi_select', options: ['North', 'South'] }],
    } },
  };
  const aliases = groupAliases(meta);
  assert.equal(Object.keys(aliases).length, 2, 'both columns join one group');
  const next = setColumnValueIn(EMPTY, 'orders', 'region', ['North'], aliases);
  assert.deepEqual(columnValuesIn(next, 'stores', aliases).area, ['North'], 'the other table reads the same choice');
  assert.deepEqual(columnValuesIn(clearColumnValuesIn(next, 'stores', aliases), 'orders', aliases).region, [], 'clearing one clears both');
});
