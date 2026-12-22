import test from 'node:test';
import assert from 'node:assert/strict';
import { listedName } from '../src/lib/classifyTree.js';

const table = { level: 'table', name: 'orders', fqn: 'main.sales.orders' };

test('REQ-636: an excluded table listed under its catalog alone carries its schema name', () => {
  assert.equal(listedName(table, new Set(['main.sales.orders'])), 'sales.orders');
});

test('REQ-636: a table listed under its own schema keeps its bare name', () => {
  assert.equal(listedName(table, new Set(['main.sales', 'main.sales.orders'])), 'orders');
});

test('REQ-636: catalogs and schemas keep their own name', () => {
  assert.equal(listedName({ level: 'schema', name: 'sales', fqn: 'main.sales' }, new Set()), 'sales');
  assert.equal(listedName({ level: 'catalog', name: 'main', fqn: 'main' }, new Set()), 'main');
});
