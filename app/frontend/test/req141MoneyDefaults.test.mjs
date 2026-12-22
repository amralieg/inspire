import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PERIODS, MONEY_CURRENCY_CHOICES, STATUS_EXAMPLE, WINDOW_CHOICES, defaultMoneyRule, moneySummaryOf, windowText } from '../src/lib/moneyDefaults.js';

test('REQ-141: the value wizard defaults to USD, offers a period list and a status example, and says what it will do', () => {
  assert.equal(STATUS_EXAMPLE, 'for example closed, paid');
  assert.equal(ALL_PERIODS, 'All closed periods');
  assert.deepEqual(WINDOW_CHOICES, ['3', '6', '12', '24']);
  assert.deepEqual(MONEY_CURRENCY_CHOICES.slice(0, 3), ['USD', 'EUR', 'GBP']);
  assert.deepEqual(defaultMoneyRule(null).value, { method: 'fixed', amount: 1, currency: 'USD' });
  assert.deepEqual(defaultMoneyRule({ money_sample: { amount: 'amt', currency: 'cur' } }).value, { method: 'column', column: 'amt', currency_column: 'cur' });
  assert.equal(windowText({ periods: 6 }), 'the last 6 closed periods');
  assert.equal(windowText(null), 'every closed period');
  assert.match(moneySummaryOf({ currency: 'per_currency', value: { method: 'fixed', amount: 1, currency: 'USD' } }, 'currency'), /USD, each currency on its own/);
});
