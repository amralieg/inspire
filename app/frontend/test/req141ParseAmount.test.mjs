import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAmount } from '../src/lib/moneyAmount.js';

test('a typed amount accepts thousands separators and plain decimals', () => {
  assert.equal(parseAmount('1,200'), 1200);
  assert.equal(parseAmount(' 120.5 '), 120.5);
  assert.equal(parseAmount('1,234,567.5'), 1234567.5);
});

test('a typed amount that is not a finite number is refused', () => {
  for (const bad of ['', 'abc', 'Infinity', '1e999', '12,34', '-5x', '1 2 x']) assert.ok(Number.isNaN(parseAmount(bad)), bad);
});
