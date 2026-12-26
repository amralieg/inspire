import test from 'node:test';
import assert from 'node:assert/strict';
import { runValueTotal } from '../src/lib/runValueTotal.js';

test('REQ-025 a run in two currencies totals in the currency holding most of the value', () => {
  const vt = { run: { totals: [{ currency: 'EUR', amount: 100 }, { currency: 'USD', amount: 900 }] }, use_cases: {} };
  const got = runValueTotal(vt);
  assert.equal(got.currency, 'USD');
  assert.equal(got.amount, 900);
});
