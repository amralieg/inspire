import test from 'node:test';
import assert from 'node:assert/strict';
import { wholeMoney } from '../src/format.js';

test('D-C47-06: a non-zero amount below 1 in a plain unit reads "<1 unit", never 0', () => {
  assert.equal(wholeMoney(0.4, 'points of churn rate'), '<1 points of churn rate');
  assert.equal(wholeMoney(0, 'hours'), '0 hours');
  assert.equal(wholeMoney(1234.5, 'hours'), '1,235 hours');
});
