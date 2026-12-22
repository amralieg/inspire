import test from 'node:test';
import assert from 'node:assert/strict';
import { tableFiltersSummary } from '../src/lib/implementWizard.js';

test('a build with no row filters shows no table filters line', () => {
  assert.equal(tableFiltersSummary([], ['a.b.c']), '');
  assert.equal(tableFiltersSummary(undefined, ['a.b.c']), '');
  assert.equal(tableFiltersSummary([{ table: 'x.y.z', column: 'k' }], ['a.b.c']), '');
});

test('filters carried from Discover on a source table are named', () => {
  assert.equal(tableFiltersSummary([{ table: 'a.b.c', column: 'k' }, { table: 'a.b.d', column: 'k' }], ['a.b.c', 'a.b.d']), '2 filters on 2 tables');
  assert.equal(tableFiltersSummary([{ table: 'a.b.c', column: 'k' }], ['a.b.c']), '1 filter on 1 table');
});
