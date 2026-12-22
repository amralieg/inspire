import test from 'node:test';
import assert from 'node:assert/strict';
import { totalFormulaOf } from '../../src/lib/valueModel.js';

test('REQ-1317: groups with no records_per_year leave Records counted unknown, never 0', () => {
  const unknown = totalFormulaOf({ plan: { groups: [{ g: 'All' }, { g: 'B', records_per_year: null }] }, answers: {}, yearly: null });
  assert.equal(unknown.terms[0].value, null);
  const known = totalFormulaOf({ plan: { groups: [{ g: 'All', records_per_year: 8352 }, { g: 'B' }] }, answers: {}, yearly: null });
  assert.equal(known.terms[0].value, 8352);
});
