// REQ-263 round 2: a Grouping column that holds one value in the Launch scope makes one group. The Data groups step says so in plain
// words and offers Whole data. A column with several values, or no column at all (Whole data), says nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { groupingOneValueColumns, groupingOneValueText } from '../src/lib/runScope.js';

const profile = {
  columns: [{ name: 'product', distinct: 1 }, { name: 'paymentMethod', distinct: 4 }],
};

test('a chosen column that holds one value in scope is named, with the plain reason', () => {
  const picked = { value: 'product', columns: ['product'] };
  assert.deepEqual(groupingOneValueColumns(picked, profile), ['product']);
  assert.equal(groupingOneValueText(picked, profile), 'product has one value in this data, so it makes one group. Pick Whole data as one group or another column.');
});

test('a column with several values, or Whole data, says nothing', () => {
  assert.equal(groupingOneValueText({ value: 'paymentMethod', columns: ['paymentMethod'] }, profile), '');
  assert.equal(groupingOneValueText({ value: 'all', columns: [] }, profile), '');
  assert.equal(groupingOneValueText(null, profile), '');
});

test('only the columns that hold one value are named when several are chosen', () => {
  const picked = { value: 'product, paymentMethod', columns: ['product', 'paymentMethod'] };
  assert.deepEqual(groupingOneValueColumns(picked, profile), ['product']);
});

// REQ-353: the Data groups step never offers a column that holds one value as a Grouping choice.
import { groupingChoices } from '../src/lib/runScope.js';

test('REQ-353 a column with one value is not offered as a Grouping choice', () => {
  const withOne = { columns: [{ name: 'product', distinct: 1 }, { name: 'paymentMethod', distinct: 4 }], recommended: ['product'] };
  const values = groupingChoices(withOne).map((c) => c.value);
  assert.ok(!values.includes('product'), values.join('|'));
  assert.ok(values.includes('paymentMethod'));
  assert.ok(values.includes('all'));
});

test('REQ-353 a one-value column inside a two-column recommendation is dropped from it', () => {
  const p = { columns: [{ name: 'product', distinct: 1 }, { name: 'region', distinct: 3 }], recommended: ['product', 'region'] };
  const rec = groupingChoices(p).find((c) => c.recommended);
  assert.deepEqual(rec?.columns, ['region']);
});
