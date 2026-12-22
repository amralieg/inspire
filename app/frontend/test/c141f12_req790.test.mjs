import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('REQ-790: the value wizard assumptions panel carries no currency picker', () => {
  const s = readFileSync(new URL('../src/components/ValueDrivers.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(s, /CurrencySelect|setCurrency|currencyLocked|vd-currency/);
});
