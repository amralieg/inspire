// REQ-782 "Your adjustments": the person adds named factors the AI did not consider; each is additive (amount) or a multiplier (percent),
// and the value formula includes them before it is finalised.
const test = require('node:test');
const assert = require('node:assert/strict');
const VCP = require('../lib/valueCasePlan');

const PLAN = {
  case_noun: 'case', table: 'main.s.orders', date_column: 'event_date', days: 365, grouping: 'region',
  groupings: [{ column: 'region', label: 'By region' }],
  groups: [{ g: 'north', records_per_year: 1000, metrics: { avg_amount: 10 } }, { g: 'south', records_per_year: 3000, metrics: { avg_amount: 20 } }],
  metrics: [{ id: 'avg_amount', label: 'Average amount', column: 'avg_amount', agg: 'avg' }],
  drivers: [{ id: 'risk_avoided', label: 'Avoided', verb: 'AVOID RISK', on: true, why: '', asks: [
    { id: 'incidents_per_year', label: 'Incidents', kind: 'count', source: 'data', metric: 'records' },
    { id: 'cost_per_incident', label: 'Cost', kind: 'money', source: 'data', metric: 'avg_amount' },
    { id: 'reduction_pct', label: 'Prevented', kind: 'pct', source: 'estimate', default: 30, why: '' }] }],
};
const answers = (adjustments) => ({ shape: 2, currency: 'USD', attribution_pct: 100, grouping: 'region', excluded_groups: [], calculated: true,
  drivers: { risk_avoided: { on: true, inputs: { reduction_pct: 50 } } }, adjustments });
const row = (o) => ({ id: 'r', name: 'Seasonality', how: 'pct', dir: 'up', value: 10, to: 'total', why: 'known to the owner', ...o });
const total = (adj) => VCP.yearlyOf(PLAN, answers(adj)).yearly.total.amount;

test('REQ-782 a named percent factor multiplies and a named amount factor adds; the plain total is unchanged without them', () => {
  const base = total([]);
  assert.ok(base > 0);
  assert.equal(total([row()]), base * 1.1);
  assert.equal(total([row({ how: 'amt', dir: 'down', value: 1000 })]), base - 1000);
  const y = VCP.yearlyOf(PLAN, answers([row()])).yearly;
  assert.equal(y.before_adjustments, base);
  assert.deepEqual(y.adjustments.map((r) => r.name), ['Seasonality']);
});

test('REQ-782 an unnamed or zero factor is ignored, and an invalid one is reported, never silently applied', () => {
  const base = total([]);
  assert.equal(total([row({ name: '  ' }), row({ id: 'z', value: 0 })]), base);
  const bad = VCP.yearlyOf(PLAN, answers([row({ how: 'pct', dir: 'down', value: 150 })]));
  assert.match(JSON.stringify(bad), /percent down cannot be over 100/);
});
