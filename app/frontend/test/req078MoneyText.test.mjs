import test from 'node:test';
import assert from 'node:assert/strict';
import { moneyText } from '../src/lib/buildNext.js';

test('REQ-078 a value that is not a finite number is never shown as NaN or Infinity', () => {
  assert.equal(moneyText({ currency: 'USD', amount: NaN }), '');
  assert.equal(moneyText({ currency: 'USD', amount: Infinity }), '');
  assert.equal(moneyText({ currency: 'USD', amount: 1500000 }), 'USD 1.5M');
});
