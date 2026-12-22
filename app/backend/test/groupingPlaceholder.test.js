const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../lib/groupingRule');

test('REQ-263 the redaction placeholder never becomes a Grouping column and runs as Whole data', () => {
  assert.deepEqual(R.groupByColumns('a data value'), []);
  assert.equal(R.groupByMode('A Data Value').mode, 'all');
  assert.deepEqual(R.groupByColumns('a data value, region'), ['region']);
});

test('REQ-263 a real column list is unchanged', () => {
  assert.deepEqual(R.groupByColumns('region, country'), ['region', 'country']);
});
