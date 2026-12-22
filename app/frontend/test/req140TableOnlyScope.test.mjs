// REQ-140: picking one table sends only that table to 01_uc_metadata, never its schema or catalog.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pickedScope } from '../src/lib/catalogList.js';

const T = 'cat_a.sch_a.orders';
const S = 'cat_a.sch_a';
const C = 'cat_a';

// The old behaviour: every chip is read whole next to the table.
const widening = (catalogs, schemas, tables) => ({ entries: [...catalogs, ...schemas, ...tables] });
const readsOnlyTheTable = (scope) => scope.entries.length === 1 && scope.entries[0] === T;

test('REQ-140: the real picked scope reads only the table while its schema and catalog chips stay on (must-keep)', () => {
  assert.ok(readsOnlyTheTable(pickedScope([C], [S], [T])));
  assert.ok(readsOnlyTheTable(pickedScope([], [S], [T])));
});

test('REQ-140: the same check rejects a scope that also reads the schema and catalog (planted must-fail)', () => {
  assert.equal(readsOnlyTheTable(widening([C], [S], [T])), false);
});
