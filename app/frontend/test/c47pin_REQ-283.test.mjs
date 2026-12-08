// REQ-283 (pin): the Launch picker scope line always matches the picks. Picking a schema reads that schema ("1 schema"); unpicking it leaves
// nothing in scope, never "the whole catalog"; a table picked after the schema reads as "1 table". A catalog is whole only while nothing under it is picked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pickedScope, scopeSummary, wholeCatalogsWithoutPicks } from '../src/lib/catalogList.js';

const C = 'scratch_cat';
const S = 'scratch_cat.sales';
const T = 'scratch_cat.sales.orders';

test('REQ-283: picking the schema shows "1 schema", not a whole catalog', () => {
  const whole = wholeCatalogsWithoutPicks([C], [S], []);
  assert.deepEqual(whole, []);
  assert.equal(scopeSummary(pickedScope([C], [S], [], whole)), '1 schema');
});

test('REQ-283: toggling the schema off leaves nothing in scope when the catalog was not picked whole', () => {
  const scope = pickedScope([C], [], [], []);
  assert.deepEqual(scope.entries, []);
  assert.equal(scopeSummary(scope), '');
});

test('REQ-283: picking the base table after the schema pick gives "1 table"', () => {
  const whole = wholeCatalogsWithoutPicks([C], [S], [T]);
  assert.equal(scopeSummary(pickedScope([C], [S], [T], whole)), '1 table');
});
