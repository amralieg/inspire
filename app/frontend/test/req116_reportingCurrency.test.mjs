import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/reportingCurrency.js';

test('116 reportingCurrency', () => {
  const { resolveCurrency } = m;
  assert.equal(resolveCurrency({ reporting: 'EUR' }), 'EUR');
  assert.equal(resolveCurrency({ kpiUnit: 'USD', reporting: 'EUR' }), 'USD');
  assert.equal(resolveCurrency({}), null);
});
