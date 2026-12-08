// c26 sw3 (REQ-654): value at stake is bounded, a data ask must fit its input, and the same inputs give the same number.
const test = require('node:test');
const assert = require('node:assert/strict');
const VCP = require('../lib/valueCasePlan');
const { stakeShort } = require('../../frontend/src/lib/targetKpi.js');

const COLUMNS = [{ column_name: 'region', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'amount', data_type: 'DOUBLE', ordinal_position: 2 },
  { column_name: 'event_date', data_type: 'DATE', ordinal_position: 3 }];
const reply = (obj) => ({ choices: [{ message: { content: JSON.stringify(obj) } }] });
const MODEL = reply({ case_noun: 'order', groupings: [{ column: 'region', label: 'By region' }], metrics: [{ id: 'amt', label: 'Amount', column: 'amount', agg: 'sum_per_year' }],
  drivers: [{ id: 'time_saved', on: true, asks: [{ id: 'events_per_year', source: 'data', metric: 'records' }, { id: 'cost_per_hour', source: 'data', metric: 'amt' }] }] });
const ROWS = [{ g: 'north', records: '40000', days: '365', m_amt: '90000000' }, { g: 'south', records: '31561', days: '365', m_amt: '70000000' }];
const ANSWERS = { currency: 'USD', drivers: { time_saved: { on: true } } };
const yearlyFrom = (data) => {
  const plan = VCP.planFrom(data, COLUMNS, 'region');
  const { groups } = VCP.groupsFrom(ROWS, plan, { records: 71561, days: 365 });
  return VCP.yearlyOf({ ...plan, groups }, ANSWERS).yearly;
};

test('a per-unit rate is never bound to a yearly sum or a record count: the realistic fixture stays under 100M USD', () => {
  const y = yearlyFrom(MODEL);
  assert.ok(y.total.amount <= 1e8, `total ${y.total.amount}`);
});

test('a yearly total input still takes a sum_per_year metric (the fit rule does not drop valid asks)', () => {
  const plan = VCP.planFrom(reply({ groupings: [], metrics: [{ id: 'amt', label: 'Amount', column: 'amount', agg: 'sum_per_year' }],
    drivers: [{ id: 'revenue_uplift', on: true, asks: [{ id: 'base_revenue_per_year', source: 'data', metric: 'amt' }] }] }), COLUMNS, 'region');
  const ask = plan.drivers.find((d) => d.id === 'revenue_uplift').asks.find((a) => a.id === 'base_revenue_per_year');
  assert.equal(ask.source, 'data');
});

test('whatever the plan holds, the yearly total never passes the hard cap and says it was capped', () => {
  const plan = VCP.planFrom(reply({ drivers: [{ id: 'revenue_uplift', on: true, asks: [{ id: 'base_revenue_per_year', source: 'estimate', default: 1e21, why: 'x' }, { id: 'uplift_pct', source: 'estimate', default: 100, why: 'x' }] }] }), COLUMNS, '');
  const y = VCP.yearlyOf({ ...plan, groups: [] }, ANSWERS).yearly;
  assert.ok(y.total.amount <= VCP.MAX_YEARLY_USD, `total ${y.total.amount}`);
  assert.equal(y.capped, true);
});

test('the business revenue the user gave is the bound when it is lower than the hard cap', () => {
  const plan = VCP.planFrom(reply({ drivers: [{ id: 'revenue_uplift', on: true, asks: [{ id: 'base_revenue_per_year', source: 'estimate', default: 5e9, why: 'x' }, { id: 'uplift_pct', source: 'estimate', default: 100, why: 'x' }] }] }), COLUMNS, '');
  const y = VCP.yearlyOf({ ...plan, groups: [], business_revenue: 1e8 }, ANSWERS).yearly;
  assert.ok(y.total.amount <= 1e8, `total ${y.total.amount}`);
});

test('the compact amount never prints a billion count of B: a trillion or more reads as T', () => {
  assert.equal(stakeShort(2.24e12, { kind: 'money', unit: 'USD' }), '$2.2T'); // REQ-821b one decimal (old '$2.24T')
  assert.doesNotMatch(stakeShort(2.24e21, { kind: 'money', unit: 'USD' }), /\d{6,}B/);
});

test('two unrelated use cases get the same value only from the same inputs', () => {
  const a = yearlyFrom(MODEL);
  const other = reply({ case_noun: 'claim', groupings: [{ column: 'region', label: 'By region' }], metrics: [],
    drivers: [{ id: 'risk_avoided', on: true, asks: [{ id: 'incidents_per_year', source: 'data', metric: 'records' }] }] });
  const plan = VCP.planFrom(other, COLUMNS, 'region');
  const { groups } = VCP.groupsFrom(ROWS, plan, { records: 71561, days: 365 });
  const b = VCP.yearlyOf({ ...plan, groups }, { currency: 'USD', drivers: { risk_avoided: { on: true } } }).yearly;
  assert.notEqual(a.total.amount, b.total.amount);
});

// RC11KF-K04-03: a kind label of over 60 characters is kept whole, never cut mid-word at a fixed length.
test('planFrom keeps a kind label of over 60 characters whole', () => {
  const label = 'Fewer decisions based on distorted franchise counts and revenue per location';
  const plan = VCP.planFrom(reply({ case_noun: 'order', drivers: [{ id: 'time_saved', label, on: true }] }), COLUMNS, 'region');
  assert.equal(plan.drivers.find((d) => d.id === 'time_saved').label, label);
});
