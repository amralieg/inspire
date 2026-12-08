// REQ-594b: value inputs: the volume touched per year is read from the data where possible; the risk kind has its own step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { totalFormulaOf } from '../src/lib/valueModel.js';
import { driversOn } from '../src/lib/valueWizard.js';

const { groupsFrom } = createRequire(import.meta.url)('../../backend/lib/valueCasePlan.js');

test('REQ-594b: the server reads the volume a year from the data rows and scales it from the days of data', () => {
  const plan = { metrics: [], grouping: null };
  const { days, groups } = groupsFrom([{ g: 'All', records: 1000 }], plan, { records: 1000, days: 73 });
  assert.equal(days, 73);
  assert.equal(groups[0].records_per_year, 5000, '1000 records in 73 days is 5000 a year (365/73)');
});

test('REQ-594b: the formula volume term is sourced "data" when groups were read, and "assumption" when none were', () => {
  const plan = { case_noun: 'order', groups: [{ g: 'A', records_per_year: 7000 }, { g: 'B', records_per_year: 3000 }], drivers: [] };
  const vol = (p) => totalFormulaOf({ plan: p, answers: { drivers: {} }, yearly: null }).terms.find((t) => t.id === 'volume');
  assert.deepEqual([vol(plan).value, vol(plan).source], [10000, 'data']);
  assert.equal(vol({ ...plan, groups: [] }).source, 'assumption');
});

test('REQ-594b: a ticked risk kind is a wizard step of its own (driver page), an unticked one is not', () => {
  const plan = { drivers: [{ id: 'risk_avoided', label: 'Losses avoided' }, { id: 'time_saved', label: 'Time saved' }] };
  assert.deepEqual(driversOn(plan, { drivers: { risk_avoided: { on: true }, time_saved: { on: false } } }).map((d) => d.id), ['risk_avoided']);
  const dialog = readFileSync(new URL('../src/components/CalculateValueDialog.jsx', import.meta.url), 'utf8');
  assert.match(dialog, /driversOn\(plan, answers\)\.map\(\(d\) => `driver:\$\{d\.id\}`\)/, 'each ticked kind adds a driver page');
  assert.match(readFileSync(new URL('../../backend/lib/valueCasePlan.js', import.meta.url), 'utf8'), /risk_avoided: 'AVOID RISK'/, 'the risk kind is a plan driver');
});
