import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pickedScope, restoredWholeCatalogs, savedWholeCatalogs } from '../src/lib/catalogList.js';

const picks = { selectedCatalogs: ['a', 'b'], wholeCatalogs: ['a', 'b'], selectedSchemas: [], selectedTables: ['a.s.t1', 'a.s.t2'] };

test('REQ-388 a profile saved after table picks lists only the catalog still picked whole, and restoring it reads the same tables', () => {
  const saved = { ...picks, wholeCatalogs: savedWholeCatalogs(picks) };
  assert.deepEqual(saved.wholeCatalogs, ['b']);
  const restored = restoredWholeCatalogs(saved);
  assert.deepEqual(restored, ['b']);
  const scope = pickedScope(saved.selectedCatalogs, saved.selectedSchemas, saved.selectedTables, restored);
  assert.deepEqual(scope.tables, ['a.s.t1', 'a.s.t2']);
  assert.deepEqual(scope.catalogs, ['b']);
});

test('REQ-388 a profile saved before the fix, still marking the catalog whole after table picks, restores without that flag', () => {
  assert.deepEqual(restoredWholeCatalogs(picks), ['b']);
  assert.deepEqual(restoredWholeCatalogs({ selectedCatalogs: ['a'], selectedTables: ['a.s.t'] }), []);
  assert.deepEqual(restoredWholeCatalogs({ selectedCatalogs: ['a'] }), ['a']);
});

test('REQ-388 the Start page saves and restores through those two functions', () => {
  const src = readFileSync(new URL('../src/pages/LaunchPage.jsx', import.meta.url), 'utf8');
  assert.match(src, /wholeCatalogs: savedWholeCatalogs\(form\)/);
  assert.match(src, /wholeCatalogs: restoredWholeCatalogs\(spec\)/);
});
