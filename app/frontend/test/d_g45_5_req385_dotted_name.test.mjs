import test from 'node:test';
import assert from 'node:assert/strict';
import { dottedName } from '../src/lib/columnHits.js';

test('REQ-385: the full dotted name is catalog.schema.table.column, collapsed or not, and <..> only stands for a real catalog.schema', () => {
  assert.equal(dottedName('main.sales.orders', 'segment', false), 'main.sales.orders.segment');
  assert.equal(dottedName('main.sales.orders', 'segment', true), '<..>.orders.segment');
});

test('REQ-385 must-keep: a table with no catalog.schema reads table.column with no empty or <..> part', () => {
  assert.equal(dottedName('orders', 'segment', true), 'orders.segment');
  assert.equal(dottedName('orders', 'segment', false), 'orders.segment');
});
