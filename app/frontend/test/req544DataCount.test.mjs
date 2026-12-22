import test from 'node:test';
import assert from 'node:assert/strict';
import { choiceCount, scopeChoices } from '../src/lib/valueScope.js';

const facts = { rows: 1200, first: '2023-01-05', last: '2024-06-30', date_column: 'order_date' };

test('REQ-544 the All data card says how many records it keeps', () => {
  const all = scopeChoices(facts).find((c) => c.id === 'all');
  assert.match(choiceCount(all, facts, 'order'), /1[, ]?200 orders/);
});

test('REQ-544 the other cards and a count that is unknown say nothing', () => {
  const last = scopeChoices(facts).find((c) => c.id === 'last_12');
  assert.equal(choiceCount(last, facts, 'order'), '');
  assert.equal(choiceCount({ id: 'all' }, { rows: null }, 'order'), '');
});
