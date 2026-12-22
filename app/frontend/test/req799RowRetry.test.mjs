import test from 'node:test';
import assert from 'node:assert/strict';
import { failedListings, FAILED_ROWS_SHOWN } from '../src/lib/tableUsability.js';

test('REQ-799: each failed schema and catalog is its own row, so Try again retries that row and no other', () => {
  const listed = { 'main.a': { tables: ['main.a.t'] }, 'main.b': { tables: [], error: 'lost' }, 'main.c': { tables: [], error: 'lost' } };
  const catalogs = { other: { error: 'no schemas' }, main: { schemas: ['a', 'b', 'c'] } };
  assert.deepEqual(failedListings(listed, catalogs), [
    { kind: 'catalog', name: 'other', error: 'no schemas' },
    { kind: 'schema', name: 'main.b', error: 'lost' },
    { kind: 'schema', name: 'main.c', error: 'lost' },
  ]);
});

test('REQ-799 must-keep: listings that worked and empty input add no row', () => {
  assert.deepEqual(failedListings({ 'main.a': { tables: ['main.a.t'] } }, { main: { schemas: ['a'] } }), []);
  assert.deepEqual(failedListings(undefined, undefined), []);
  assert.ok(FAILED_ROWS_SHOWN >= 1);
});
