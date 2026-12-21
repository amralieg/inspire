// REQ-244: a numeric row filter (a column at least a bound) saved in Table Scope is kept in the use case's Data Filters, with its column.
const test = require('node:test');
const assert = require('node:assert/strict');
const { dataFiltersOf } = require('../lib/dataFilters');
const { parseTableScopeText } = require('../lib/inspireJobParams');

const scopes = parseTableScopeText(JSON.stringify({
  'main.s.stores': { columns: ['franchiseID'], rows: [{ column: 'franchiseID', op: '>=', values: ['3000001'] }] },
})).scopes;

test('REQ-244: the numeric row filter franchiseID >= 3000001 is kept in the Data Filters of a use case over that table', () => {
  const got = dataFiltersOf({ primary_table: 'main.s.stores', tables_involved: '' }, scopes);
  assert.equal(got.length, 1, 'the bound is listed, not dropped');
  assert.equal(got[0].column, 'franchiseID');
  assert.match(got[0].text, /3000001/);
});

test('REQ-244: a table with no saved filter has no Data Filters (the bound does not leak to other tables)', () => {
  assert.deepEqual(dataFiltersOf({ primary_table: 'main.s.other', tables_involved: '' }, scopes), []);
});
