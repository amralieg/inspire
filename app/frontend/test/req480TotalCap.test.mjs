import test from 'node:test';
import assert from 'node:assert/strict';
import { totalMoneyText } from '../src/lib/valueLedger.js';

test('REQ-480: a total above 20M reads 20+M and never the amount', () => {
  assert.equal(totalMoneyText('USD', 100e6), '$20+M');
  assert.equal(totalMoneyText('USD', 97.1e6), '$20+M');
});

test('REQ-480: a total at or below 20M keeps its figure', () => {
  assert.equal(totalMoneyText('USD', 20e6), '$20M');
  assert.equal(totalMoneyText('USD', 8.4e6), '$8.4M');
});
