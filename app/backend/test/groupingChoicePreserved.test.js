// REQ-199, REQ-329, REQ-331: the grouping a person chose (a typed column, or Global by a vibe) is read back as chosen, never swapped.
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../lib/groupingRule');

const twelve = (records) => Array.from({ length: 12 }, (_, i) => ({ path: [`g${i}`], records }));

test('a chosen column reads back as that column, not all', () => {
  assert.deepEqual(R.groupByMode('transaction_type'), { mode: 'columns', columns: ['transaction_type'] });
  assert.deepEqual(R.groupByColumns(' transaction_type , transaction_type '), ['transaction_type']);
});

test('Global chosen by the person reads as all, and a column next to all is flagged mixed, never silently dropped', () => {
  assert.equal(R.groupByMode('all').mode, 'all');
  assert.equal(R.groupByMode('').mode, 'all');
  assert.deepEqual(R.groupByMode('all, transaction_type'), { mode: 'mixed', columns: ['all', 'transaction_type'] });
});

test('twelve groups with enough records each keep the chosen column as their level, not one Global group', () => {
  const got = R.effectiveGroups('transaction_type', twelve(R.GROUP_MIN_RECORDS));
  assert.equal(new Set(got.map((row) => row.group)).size, 12);
  assert.ok(got.every((row) => row.level === 'transaction_type'));
});

test('must-keep: groups too small to stand move up to Global, which is the only case where the chosen column is not the level', () => {
  const got = R.effectiveGroups('transaction_type', twelve(R.GROUP_MIN_RECORDS - 1));
  assert.ok(got.every((row) => row.group === R.GROUP_GLOBAL && row.level === R.GROUP_ALL));
});

test('a person who chose all gets one Global level whatever the groups hold', () => {
  const got = R.effectiveGroups('all', twelve(R.GROUP_MIN_RECORDS));
  assert.ok(got.every((row) => row.group === R.GROUP_GLOBAL));
});
