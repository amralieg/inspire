import test from 'node:test';
import assert from 'node:assert/strict';
import { isFixedAmount } from '../src/lib/moneyDefaults.js';

test('REQ-102 a fixed measuring amount is a finite positive number', () => {
  for (const ok of ['120', '0.5', 3]) assert.equal(isFixedAmount(ok), true, String(ok));
  for (const bad of ['', '0', '-4', 'abc', 'Infinity', '1e999', null]) assert.equal(isFixedAmount(bad), false, String(bad));
});
