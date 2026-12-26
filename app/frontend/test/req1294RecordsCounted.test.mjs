import test from 'node:test';
import assert from 'node:assert/strict';
import { totalFormulaOf } from '../src/lib/valueModel.js';

const empty = { case_noun: 'record', groups: [], drivers: [] };

test('REQ-1294 must-fail case: no groups and no counted scope gives Not set, never 0', () => {
  const t = totalFormulaOf({ plan: empty, answers: { drivers: {} }, yearly: null }).terms[0];
  assert.equal(t.value, null);
  assert.equal(t.label, 'Not set');
  assert.equal(totalFormulaOf({ plan: null, answers: null, yearly: null }).terms[0].value, null);
});

test('REQ-1294 must-keep case: counted scope rows and plan groups still give a count', () => {
  const scoped = totalFormulaOf({ plan: empty, answers: { drivers: {}, scope: { rows_after: 50 } }, yearly: null }).terms[0];
  assert.equal(scoped.value, 50);
  assert.equal(scoped.label, '50 records in scope');
  const grouped = totalFormulaOf({ plan: { ...empty, groups: [{ g: 'A', records_per_year: 6000 }, { g: 'B', records_per_year: 3000 }] }, answers: { drivers: {} }, yearly: null }).terms[0];
  assert.equal(grouped.value, 9000);
  assert.match(grouped.label, /^9,?000 records a year/);
});
