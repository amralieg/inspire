import test from 'node:test';
import assert from 'node:assert/strict';
import { tableCoverageUnused } from '../src/lib/v130UseCase.js';

test('tableCoverageUnused lists each unused table with its reason and the used count', () => {
  const results = { table_coverage: { business: 6, used: 4, reasons: { 'c.s.a': 'no key' }, reference_reasons: { 'c.s.r': 'joins c.s.b' } } };
  assert.deepEqual(tableCoverageUnused(results), {
    business: 6, used: 4,
    unused: [{ table: 'c.s.a', kind: 'business', reason: 'no key' }, { table: 'c.s.r', kind: 'reference', reason: 'joins c.s.b' }],
  });
});

test('tableCoverageUnused is null when the run recorded no unused table', () => {
  assert.equal(tableCoverageUnused({}), null);
  assert.equal(tableCoverageUnused({ table_coverage: { business: 3, used: 3, reasons: {} } }), null);
});
