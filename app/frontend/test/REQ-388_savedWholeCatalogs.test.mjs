import test from 'node:test';
import assert from 'node:assert/strict';
import { savedWholeCatalogs } from '../src/lib/catalogList.js';

test('REQ-388 a saved profile drops a whole-catalog flag once a table or schema under it is picked', () => {
  assert.deepEqual(savedWholeCatalogs({ wholeCatalogs: ['a', 'b'], selectedSchemas: [], selectedTables: ['a.s.t'] }), ['b']);
  assert.deepEqual(savedWholeCatalogs({ wholeCatalogs: ['a'], selectedSchemas: ['a.s'], selectedTables: [] }), []);
});

test('REQ-388 a catalog with no picks under it stays whole', () => {
  assert.deepEqual(savedWholeCatalogs({ wholeCatalogs: ['a'], selectedSchemas: ['b.s'], selectedTables: [] }), ['a']);
  assert.deepEqual(savedWholeCatalogs({}), []);
});
