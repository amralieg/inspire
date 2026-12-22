import test from 'node:test';
import assert from 'node:assert/strict';
import { splitEstimate } from '../src/records.js';

// RC7-B-12: stored text now reads "(estimate: depends on x)"; the "Estimate, based on" note must survive, and the old bracket form still reads.
test('splitEstimate reads the plain "(estimate: ...)" form the agent now stores', () => {
  assert.deepEqual(splitEstimate('Margin at risk (estimate: depends on order_quantity)'), { text: 'Margin at risk', note: 'Estimate, based on order quantity.' });
  assert.deepEqual(splitEstimate('Margin at risk (Estimate: depends on `order_quantity`) per week'), { text: 'Margin at risk per week', note: 'Estimate, based on order quantity.' });
  assert.deepEqual(splitEstimate('Saving (estimate: depends on c.s.orders)'), { text: 'Saving', note: 'Estimate, based on the data behind this record.' });
});

test('splitEstimate still reads the old bracket form', () => {
  assert.deepEqual(splitEstimate('Margin at risk [ESTIMATE: depends on `order_quantity`]'), { text: 'Margin at risk', note: 'Estimate, based on order quantity.' });
  assert.deepEqual(splitEstimate('Plain text'), { text: 'Plain text', note: '' });
});

test('REQ-306: a bare "Estimate: depends on <table path>" and the "estimated" wording leave no table name in the value', () => {
  assert.deepEqual(splitEstimate('Saving Estimate: depends on c.s.orders'), { text: 'Saving', note: 'Estimate, based on the data behind this record.' });
  assert.deepEqual(splitEstimate('Saving (estimated, depends on c.s.orders)'), { text: 'Saving', note: 'Estimate, based on the data behind this record.' });
  assert.deepEqual(splitEstimate('Saving [estimate: depends on price, quantity]'), { text: 'Saving', note: 'Estimate, based on price and quantity.' });
  assert.deepEqual(splitEstimate('An estimate of the total'), { text: 'An estimate of the total', note: '' });
});
