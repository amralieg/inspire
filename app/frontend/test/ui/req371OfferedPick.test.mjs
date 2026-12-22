import test from 'node:test';
import assert from 'node:assert/strict';
import { offeredPick } from '../../src/lib/tableRelationships.js';

test('REQ-371 a table no longer picked under Unity Catalog is not a source or target', () => {
  const tables = ['main.s.orders', 'main.s.customers'];
  assert.equal(offeredPick('main.s.orders', tables), 'main.s.orders');
  assert.equal(offeredPick('main.s.orders', ['main.s.customers']), '');
  assert.equal(offeredPick('', tables), '');
  assert.equal(offeredPick('main.s.orders', undefined), '');
});
