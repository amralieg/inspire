// c138g18 REQ-768 / REQ-770: every value number is relatable to the data read. The total follows the record count and the data's own
// amounts; it is never a fixed figure, and with no records it is zero, not an invented amount. The driver defaults carry no preset money.
const test = require('node:test');
const assert = require('node:assert/strict');
const VCP = require('../lib/valueCasePlan');
const DEF = require('../lib/valueDrivers.json');

const planOf = (north, south, avg = 10) => ({
  case_noun: 'case', table: 'main.s.orders', date_column: 'event_date', days: 365, grouping: 'region',
  groupings: [{ column: 'region', label: 'By region' }],
  groups: [{ g: 'north', records_per_year: north, metrics: { avg_amount: avg } }, { g: 'south', records_per_year: south, metrics: { avg_amount: avg } }],
  metrics: [{ id: 'avg_amount', label: 'Average amount', column: 'avg_amount', agg: 'avg' }],
  drivers: [{ id: 'risk_avoided', label: 'Avoided', verb: 'AVOID RISK', on: true, why: '', asks: [
    { id: 'incidents_per_year', label: 'Incidents', kind: 'count', source: 'data', metric: 'records' },
    { id: 'cost_per_incident', label: 'Cost', kind: 'money', source: 'data', metric: 'avg_amount' },
    { id: 'reduction_pct', label: 'Prevented', kind: 'pct', source: 'estimate', default: 30, why: '' }] }],
});
const answers = { shape: 2, currency: 'USD', attribution_pct: 100, grouping: 'region', excluded_groups: [], calculated: true,
  drivers: { risk_avoided: { on: true, inputs: { reduction_pct: 50 } } } };
const total = (plan) => VCP.yearlyOf(plan, answers).yearly.total.amount;

test('REQ-768 the total scales with the records read and with the data amount, so no figure is invented', () => {
  const base = total(planOf(1000, 3000));
  assert.ok(base > 0);
  assert.equal(total(planOf(2000, 6000)), base * 2, 'twice the records, twice the value');
  assert.equal(total(planOf(1000, 3000, 20)), base * 2, 'twice the data amount, twice the value');
  assert.notEqual(base, 1000000, 'never the generic one-million placeholder');
});

test('REQ-768 with no records read the value is zero, never a fallback amount', () => {
  assert.equal(total(planOf(0, 0)), 0);
});

test('REQ-770 the driver definitions preset no money or count: each number is read from the data or typed by the person', () => {
  for (const d of DEF.drivers) for (const i of d.inputs) assert.equal(i.default, undefined, `${d.id}.${i.id} has no preset`);
});
