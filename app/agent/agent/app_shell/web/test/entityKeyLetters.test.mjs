import test from 'node:test';
import assert from 'node:assert/strict';
import { entityName } from '../src/format.js';

test('REQ-056: a lettered record id with no name column never appears in a sentence', () => {
  assert.equal(entityName({ customer_id: 'CUST-0042' }, 'customer_id', { sentence: true }), '');
  assert.equal(entityName({ customer_id: 'CUST-0042', customer_name: 'Golden Gate Bakery' }, 'customer_id', { sentence: true }), 'Golden Gate Bakery');
  assert.equal(entityName({ customer_id: 'CUST-0042' }, 'customer_id'), 'CUST-0042');
});
