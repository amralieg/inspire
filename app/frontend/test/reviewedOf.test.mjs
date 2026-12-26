import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewedOf } from '../src/lib/valueLabels.js';

const yearly = { calculated: true, total: { unit: 'USD', amount: 900000 } };

test('REQ-1572: a saved value the server counts as a provisional estimate is not labelled reviewed', () => {
  assert.equal(reviewedOf(yearly, { status: 'estimated', amount: 900000 }), false);
});

test('REQ-1572: a value the server counts as calculated, or with no totals read yet, stays reviewed', () => {
  assert.equal(reviewedOf(yearly, { status: 'calculated', amount: 900000 }), true);
  assert.equal(reviewedOf(yearly, null), true);
  assert.equal(reviewedOf(yearly, { status: 'estimated', amount: 400000 }), true);
});

test('REQ-1572: a value saved without the accept tick is never reviewed', () => {
  assert.equal(reviewedOf({ ...yearly, calculated: false }, { status: 'calculated', amount: 900000 }), false);
});
