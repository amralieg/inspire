// REQ-362: picking a table lists its related tables with the matching columns (declared keys first, name matches across the picked tables).
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../lib/relationships');

const ORDERS = 'main.s.orders';
const CUSTOMERS = 'main.s.customers';
const col = (table, column_name) => ({ table, column_name });

test('REQ-362: orders.customer_id is related to customers.customer_id by matching column name', () => {
  const got = R.relationshipsOfTable(ORDERS, { columns: [col(ORDERS, 'order_id'), col(ORDERS, 'customer_id'), col(CUSTOMERS, 'customer_id'), col(CUSTOMERS, 'name')] });
  assert.deepEqual(got.suggestions, [{ from: { table: ORDERS, column: 'customer_id' }, to: { table: CUSTOMERS, column: 'customer_id' }, source: 'matching column name' }]);
});

test('REQ-362: unrelated column names make no relationship', () => {
  const got = R.relationshipsOfTable(ORDERS, { columns: [col(ORDERS, 'order_id'), col(CUSTOMERS, 'name')] });
  assert.deepEqual(got.suggestions, []);
});
