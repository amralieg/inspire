const test = require('node:test');
const assert = require('node:assert');
const { dataFiltersOf } = require('../lib/dataFilters.js');
const { parseTableScopeText } = require('../lib/inspireJobParams');

const record = (values) => parseTableScopeText(JSON.stringify({ 'main.s.stores': { columns: ['franchiseID'], rows: [{ column: 'franchiseID', op: '>=', values }] } })).scopes;

test('a bound saved as one number is kept in the Data Filters record', () => {
  for (const values of [3000001, '3000001', ['3000001']]) {
    assert.deepStrictEqual(dataFiltersOf({ primary_table: 'main.s.stores' }, record(values)), [{ column: 'franchiseID', text: '≥ 3000001' }], String(values));
  }
});

test('a row with no value stays out', () => {
  assert.deepStrictEqual(dataFiltersOf({ primary_table: 'main.s.stores' }, record(null)), []);
});
