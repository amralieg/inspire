// REQ-768: the live value path (prompt -> model reply -> plan -> counted groups -> yearly inputs shown) on a neutral table of N rows.
// Every shown input names the data it was read from, or is marked assumed; no input is a bare generic estimate.
const test = require('node:test');
const assert = require('node:assert/strict');
const VCP = require('../lib/valueCasePlan');

const N = 4321;
const COLUMNS = [{ column_name: 'kind', data_type: 'STRING' }, { column_name: 'amount', data_type: 'DOUBLE' }, { column_name: 'created', data_type: 'DATE' }];
const reply = (obj) => ({ choices: [{ message: { content: JSON.stringify(obj) } }] });
const ASKS = (why) => [
  { id: 'events_per_year', source: 'estimate', default: 1200, why },
  { id: 'people', source: 'estimate', default: 10, why },
  { id: 'hours_saved', source: 'estimate', default: 1, why },
  { id: 'cost_per_hour', source: 'estimate', default: 50, why },
];
const planWith = (why) => VCP.planFrom(reply({ case_noun: 'order', drivers: [{ id: 'time_saved', on: true, why: 'x', asks: ASKS(why) }] }), COLUMNS, '', N);
const yearlyOf = (plan) => VCP.yearlyOf({ ...plan, groups: [{ g: 'All', records_per_year: N, metrics: {} }] }, { currency: 'USD', calculated: true });

test('the prompt tells the model the record count and that event counts come from the data', () => {
  const user = VCP.planMessages({ table: 't', columns: COLUMNS, rows: N })[1].content;
  assert.match(user, /Rows: 4,321/);
  assert.match(user, /Numeric columns: amount/);
  assert.match(VCP.planMessages({ table: 't', columns: COLUMNS, rows: N })[0].content, /count of events or incidents is source data/);
});

test('an estimate whose why names no row count or numeric column is marked assumed', () => {
  const asks = planWith('typical for most teams').drivers.find((d) => d.id === 'time_saved').asks;
  for (const a of asks) assert.equal(a.assumed, true, a.id);
  const shown = yearlyOf(planWith('typical for most teams')).yearly.parts[0].inputs;
  for (const i of shown) assert.equal(i.assumed, true, i.id);
});

test('an estimate whose why names the row count keeps its basis and is not marked assumed', () => {
  const asks = planWith('about the 4,321 rows read').drivers.find((d) => d.id === 'time_saved').asks;
  for (const a of asks) assert.ok(!a.assumed, a.id);
});

test('a data input shown names the records read; the shown figure is N', () => {
  const plan = VCP.planFrom(reply({ case_noun: 'order', drivers: [{ id: 'time_saved', on: true, why: 'x', asks: [{ id: 'events_per_year', source: 'data', metric: 'records' }, ...ASKS('typical').slice(1)] }] }), COLUMNS, '', N);
  const inputs = yearlyOf(plan).yearly.parts[0].inputs;
  const events = inputs.find((i) => i.id === 'events_per_year');
  assert.equal(events.source, 'data');
  assert.equal(events.value, N);
  assert.match(events.basis, /order count read from the data/);
  assert.ok(inputs.some((i) => i.source === 'data' && i.value === N), 'at least one shown input is the row count');
  for (const i of inputs.filter((x) => x.source !== 'data')) assert.equal(i.assumed, true, i.id);
});

test('a model that gives no usable plan still shows the record count as the event input', () => {
  const plan = { ...VCP.defaultPlanOf({ use_case: 'cost of manual work' }, COLUMNS), facts: { rows: N } };
  const inputs = yearlyOf(plan).yearly.parts[0].inputs;
  assert.equal(inputs.find((i) => i.id === 'events_per_year').value, N);
  for (const i of inputs.filter((x) => x.source !== 'data')) assert.equal(i.assumed, true, i.id);
});

test('scaling a plan to a reviewed amount marks the scaled money inputs assumed', () => {
  const plan = { ...planWith('about the 4,321 rows read'), groups: [{ g: 'All', records_per_year: N, metrics: {} }] };
  const scaled = VCP.scaleToTarget(plan, 5000);
  const money = scaled.drivers.find((d) => d.id === 'time_saved').asks.find((a) => a.id === 'cost_per_hour');
  assert.equal(money.assumed, true);
});

// REQ-768 (fix768b): the hours a task saves are in no column, so a why that only mentions a numeric column is no basis for them.
const hoursAsk = (why) => ({ ...ASKS(why)[2], default: 0.25 });
const hoursPlan = (why) => VCP.planFrom(reply({ case_noun: 'order', drivers: [{ id: 'time_saved', on: true, why: 'x', asks: [ASKS(why)[0], ASKS(why)[1], hoursAsk(why), ASKS(why)[3]] }] }), COLUMNS, '', N);

test('an hours-saved estimate that only mentions a numeric column is marked assumed, in its basis text', () => {
  const why = 'About 15 minutes saved per order by not checking the amount against peers by hand.';
  const ask = hoursPlan(why).drivers.find((d) => d.id === 'time_saved').asks.find((a) => a.id === 'hours_saved');
  assert.equal(ask.assumed, true);
  assert.match(ask.why, /\(assumed: please confirm\)/);
  const hours = yearlyOf(hoursPlan(why)).yearly.parts[0].inputs.find((i) => i.id === 'hours_saved');
  assert.equal(hours.value, 0.25);
  assert.match(hours.basis, /\(assumed: please confirm\)/);
});

test('the other inputs that name a numeric column keep their basis text', () => {
  const why = 'about the amount column read';
  const asks = hoursPlan(why).drivers.find((d) => d.id === 'time_saved').asks;
  for (const id of ['events_per_year', 'people', 'cost_per_hour']) assert.ok(!asks.find((a) => a.id === id).assumed, id);
  assert.equal(asks.find((a) => a.id === 'people').why, why);
});

// REQ-768 (fix768c): a revenue or spend total whose why names no row count or numeric column is a guess: 0 and "not known", not the model's figure.
const revPlan = (why) => VCP.planFrom(reply({ case_noun: 'order', drivers: [{ id: 'revenue_uplift', on: true, why: 'x', asks: [{ id: 'base_revenue_per_year', source: 'estimate', default: 6100000, why }, { id: 'uplift_pct', source: 'estimate', default: 3, why }] }] }), COLUMNS, '', N);
const baseAsk = (plan) => plan.drivers.find((d) => d.id === 'revenue_uplift').asks.find((a) => a.id === 'base_revenue_per_year');

test('a revenue total with no data basis is 0 and not known, not the model figure', () => {
  const a = baseAsk(revPlan('122 signups a year at about 50000 USD each'));
  assert.equal(a.default, 0);
  assert.equal(a.assumed, true);
  assert.match(a.why, /not known: set it/);
});

test('a revenue total whose why names the row count keeps its figure and basis', () => {
  const a = baseAsk(revPlan('the 4,321 rows read at about 40 each'));
  assert.equal(a.default, 6100000);
  assert.ok(!a.assumed);
});

// REQ-768 (q768m): a why with no figures of its own invents no count or price, so the model's total stays, marked assumed, for the value range check to tune.
test('a revenue total whose why gives no figures keeps the model figure, marked assumed', () => {
  const a = baseAsk(revPlan('a guess'));
  assert.equal(a.default, 6100000);
  assert.equal(a.assumed, true);
});

// REQ-768 (h768r4): a percent (a cut, an uplift) is a rate the model proposes, in no column: a why that only mentions a numeric column is no basis for it.
const pctPlan = (why) => VCP.planFrom(reply({ case_noun: 'order', drivers: [{ id: 'cost_cut', on: true, why: 'x', asks: [{ id: 'spend_per_year', source: 'estimate', default: 4000000, why: `${N} rows` }, { id: 'cut_pct', source: 'estimate', default: 5, why }] }] }), COLUMNS, '', N);
const cutAsk = (plan) => plan.drivers.find((d) => d.id === 'cost_cut').asks.find((a) => a.id === 'cut_pct');

test('a percent estimate that only mentions a numeric column is marked assumed, in its basis text', () => {
  const ask = cutAsk(pctPlan('Provisional 5% reduction through better weekly levels; amount grouped by created.'));
  assert.equal(ask.assumed, true);
  assert.match(ask.why, /\(assumed: please confirm\)/);
  const cut = yearlyOf(pctPlan('Provisional 5% reduction; amount grouped by created.')).yearly.parts[0].inputs.find((i) => i.id === 'cut_pct');
  assert.match(cut.basis, /\(assumed: please confirm\)/);
});

test('a percent estimate whose why names the row count keeps its basis', () => {
  assert.ok(!cutAsk(pctPlan(`5% of the ${N} orders read`)).assumed);
});
