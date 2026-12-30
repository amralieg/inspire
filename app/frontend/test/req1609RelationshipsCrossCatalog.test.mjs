import test from 'node:test';
import assert from 'node:assert/strict';
import { loadJsx } from './tools/renderJsx.mjs';

test('REQ-1609: tables picked from two catalogs show their full catalog.schema.table, so the same schema.table in two catalogs is told apart', async () => {
  const { nameOfIn } = await loadJsx('./src/components/RelationshipsSection.jsx');
  const nameOf = nameOfIn(['main.s.orders', 'other.s.orders', 'other.t.customers']);
  assert.equal(nameOf('main.s.orders'), 'main.s.orders');
  assert.equal(nameOf('other.s.orders'), 'other.s.orders');
  assert.equal(nameOf('other.t.customers'), 'other.t.customers');
});

test('REQ-1609 must-keep: one catalog shows the table name, and schema.table when a table name is shared', async () => {
  const { nameOfIn } = await loadJsx('./src/components/RelationshipsSection.jsx');
  const nameOf = nameOfIn(['main.s.orders', 'main.t.orders', 'main.s.customers']);
  assert.equal(nameOf('main.s.customers'), 'customers');
  assert.equal(nameOf('main.s.orders'), 's.orders');
  assert.equal(nameOf('main.t.orders'), 't.orders');
});
