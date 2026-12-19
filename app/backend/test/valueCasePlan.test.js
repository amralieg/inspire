// REQ-436/437: the AI case plan (validated against the table), its fallback, and the per-group value maths.
const test = require('node:test');
const assert = require('node:assert/strict');
const VCP = require('../lib/valueCasePlan');
const DEF = require('../lib/valueDrivers.json');

const COLUMNS = [
  { column_name: 'region', data_type: 'STRING' }, { column_name: 'status', data_type: 'STRING' },
  { column_name: 'avg_amount', data_type: 'DOUBLE' }, { column_name: 'event_date', data_type: 'DATE' },
];
const reply = (obj) => ({ choices: [{ message: { content: typeof obj === 'string' ? obj : JSON.stringify(obj) } }] });
const kindOf = (driverId, askId) => DEF.drivers.find((d) => d.id === driverId).inputs.find((i) => i.id === askId).kind;

test('a valid model JSON becomes a plan whose asks are all valid; unknown column, driver and ask are dropped', () => {
  const plan = VCP.planFrom(reply({
    case_noun: 'Fraud Case',
    case_filter: { column: 'status', op: '=', value: 'open' },
    groupings: [{ column: 'region', label: 'By region' }, { column: 'nope', label: 'By nothing' }],
    metrics: [{ id: 'avg_amount', label: 'Average amount', column: 'avg_amount', agg: 'avg' }, { id: 'bad', label: 'Bad', column: 'ghost', agg: 'avg' }],
    drivers: [
      { id: 'risk_avoided', label: 'Fraud avoided', on: true, why: 'fewer losses', asks: [
        { id: 'incidents_per_year', source: 'data', metric: 'records' },
        { id: 'cost_per_incident', source: 'data', metric: 'avg_amount' },
        { id: 'reduction_pct', source: 'estimate', default: 30, why: 'a guess' },
        { id: 'made_up_ask', source: 'estimate', default: 5, why: 'x' },
        { id: 'cost_per_incident', source: 'data', metric: 'ghost' }] },
      { id: 'not_a_driver', label: 'x', on: true, asks: [] }],
  }), COLUMNS);
  assert.equal(plan.case_noun, 'fraud case');
  assert.deepEqual(plan.case_filter, { column: 'status', op: '=', value: 'open' });
  assert.deepEqual(plan.groupings.map((g) => g.column), ['region']);
  assert.equal(plan.grouping, 'region');
  assert.deepEqual(plan.metrics.map((m) => m.id), ['avg_amount']);
  assert.ok(!plan.drivers.some((d) => d.id === 'not_a_driver'));
  for (const d of plan.drivers) {
    const def = DEF.drivers.find((x) => x.id === d.id);
    assert.ok(def, d.id);
    for (const a of d.asks) {
      assert.ok(def.inputs.some((i) => i.id === a.id), `ask ${a.id}`);
      assert.equal(a.kind, kindOf(d.id, a.id));
      if (a.source === 'data') assert.ok(a.metric === 'records' || plan.metrics.some((m) => m.id === a.metric), `metric ${a.metric}`);
      else assert.ok(Number.isFinite(a.default));
    }
  }
  const risk = plan.drivers.find((d) => d.id === 'risk_avoided');
  assert.equal(risk.label, 'Fraud avoided');
  assert.equal(risk.on, true);
  assert.deepEqual(risk.asks.map((a) => a.id), ['incidents_per_year', 'cost_per_incident', 'reduction_pct']);
  assert.equal(risk.asks[1].metric, 'avg_amount', 'the ask with an unknown metric did not replace the valid one');
});

test('invalid JSON, or no endpoint, gives the fallback plan with model null and incidents/events mapped to records', () => {
  for (const plan of [VCP.planFrom(reply('not json at all'), COLUMNS), VCP.fallbackPlan(COLUMNS)]) {
    assert.equal(plan.model, null);
    assert.deepEqual(plan.drivers.map((d) => d.id), DEF.drivers.map((d) => d.id));
    const asks = plan.drivers.flatMap((d) => d.asks.map((a) => ({ ...a, driver: d.id })));
    for (const a of asks) {
      if (['incidents_per_year', 'events_per_year'].includes(a.id)) assert.deepEqual([a.source, a.metric], ['data', 'records'], a.id);
      else assert.equal(a.source, 'estimate', a.id);
    }
    assert.equal(asks.length, DEF.drivers.reduce((n, d) => n + d.inputs.length, 0));
  }
});

// Two groups: records 1000 and 3000, average amount 10 and 20.
const PLAN = {
  case_noun: 'fraud case', table: 'main.s.orders', date_column: 'event_date', days: 365, grouping: 'region',
  groupings: [{ column: 'region', label: 'By region' }],
  groups: [{ g: 'north', records_per_year: 1000, metrics: { avg_amount: 10 } }, { g: 'south', records_per_year: 3000, metrics: { avg_amount: 20 } }],
  metrics: [{ id: 'avg_amount', label: 'Average amount', column: 'avg_amount', agg: 'avg' }],
  drivers: [
    { id: 'risk_avoided', label: 'Fraud avoided', verb: 'AVOID RISK', on: true, why: '', asks: [
      { id: 'incidents_per_year', label: 'Incidents', kind: 'count', source: 'data', metric: 'records' },
      { id: 'cost_per_incident', label: 'Cost', kind: 'money', source: 'data', metric: 'avg_amount' },
      { id: 'reduction_pct', label: 'Prevented', kind: 'pct', source: 'estimate', default: 30, why: '' }] },
    { id: 'productivity', label: 'Productivity', verb: 'REDUCE COST', on: false, why: '', asks: [
      { id: 'headcount', label: 'People', kind: 'count', source: 'estimate', default: 5, why: '' },
      { id: 'cost_per_person_year', label: 'Cost', kind: 'money', source: 'estimate', default: 1000, why: '' },
      { id: 'gain_pct', label: 'Gain', kind: 'pct', source: 'estimate', default: 1, why: '' }] },
  ],
};
const ANSWERS = {
  shape: 2, currency: 'USD', attribution_pct: 100, grouping: 'region', excluded_groups: [], calculated: true,
  drivers: { risk_avoided: { on: true, inputs: { reduction_pct: 50 } }, productivity: { on: false, inputs: { headcount: 10, cost_per_person_year: 100000, gain_pct: 10 } } },
};
const withAnswers = (patch) => ({ ...ANSWERS, ...patch });
const clone = (x) => JSON.parse(JSON.stringify(x));

test('per-group maths: 35,000 for two groups; 5,000 when the second is excluded; attribution halves it', () => {
  const all = VCP.yearlyOf(PLAN, ANSWERS);
  assert.equal(all.errors, undefined);
  assert.equal(all.yearly.total.amount, 35000);
  assert.equal(all.yearly.total.unit, 'USD');
  assert.deepEqual(all.yearly.groups, { grouping_label: 'By region', covered: 2, of: 2 });
  assert.equal(all.yearly.verb, 'AVOID RISK');
  assert.equal(all.yearly.calculated, true);
  assert.equal(all.yearly.estimated, false);
  const part = all.yearly.parts.find((p) => p.id === 'risk_avoided');
  assert.equal(part.per_group, true);
  assert.deepEqual(part.inputs.map((i) => [i.id, i.source, i.value]), [['incidents_per_year', 'data', 4000], ['cost_per_incident', 'data', 17.5], ['reduction_pct', 'estimate', 50]]);
  const one = VCP.yearlyOf(PLAN, withAnswers({ excluded_groups: ['south'] }));
  assert.equal(one.yearly.total.amount, 5000);
  assert.deepEqual([one.yearly.groups.covered, one.yearly.groups.of], [1, 2]);
  assert.equal(VCP.yearlyOf(PLAN, withAnswers({ attribution_pct: 50 })).yearly.total.amount, 17500);
  assert.equal(VCP.yearlyOf(PLAN, withAnswers({ calculated: false })).yearly.estimated, true);
});

test('a driver with no data ask is counted once, not once per group', () => {
  const on = clone(ANSWERS);
  on.drivers.risk_avoided.on = false;
  on.drivers.productivity.on = true;
  const got = VCP.yearlyOf(PLAN, on);
  assert.equal(got.yearly.total.amount, 100000);
  assert.equal(got.yearly.parts.find((p) => p.id === 'productivity').per_group, false);
});

test('a pct over 100 or a negative number is an error for that driver id', () => {
  const over = clone(ANSWERS);
  over.drivers.risk_avoided.inputs.reduction_pct = 120;
  assert.ok(VCP.yearlyOf(PLAN, over).errors.risk_avoided);
  const negative = clone(ANSWERS);
  negative.drivers.productivity.on = true;
  negative.drivers.productivity.inputs.headcount = -3;
  const got = VCP.yearlyOf(PLAN, negative);
  assert.ok(got.errors.productivity);
  assert.equal(got.errors.risk_avoided, undefined);
  assert.equal(got.yearly, undefined);
});

// REQ-768: value numbers come from the data read, never a flat default.
const T48 = [{ column_name: 'amount', data_type: 'DOUBLE' }, { column_name: 'region', data_type: 'STRING' }, { column_name: 'event_date', data_type: 'DATE' }];
const UC = { use_case: 'Grow sales', statement: 'raise revenue' };
const revenueAsk = (plan) => plan.drivers.find((d) => d.id === 'revenue_uplift').asks.find((a) => a.id === 'base_revenue_per_year');

test('REQ-768: the prompt carries the row count and the numeric columns', () => {
  const user = VCP.planMessages({ table: 't', columns: T48, useCase: UC, rows: 48210 })[1].content;
  assert.match(user, /48,210/);
  assert.match(user, /Numeric columns: amount/);
});

test('REQ-768: a revenue input is data or a number whose basis names the facts, never the flat 1000000', () => {
  const asks = (ask) => reply({ metrics: [{ id: 'amt', label: 'Amount', column: 'amount', agg: 'sum_per_year' }], drivers: [{ id: 'revenue_uplift', on: true, asks: [ask] }] });
  const fromData = revenueAsk(VCP.planFrom(asks({ id: 'base_revenue_per_year', source: 'data', metric: 'amt' }), T48));
  assert.deepEqual([fromData.source, fromData.metric], ['data', 'amt']);
  const proposed = revenueAsk(VCP.planFrom(asks({ id: 'base_revenue_per_year', source: 'estimate', default: 2410500, why: '48,210 rows at about 50 each' }), T48));
  assert.notEqual(proposed.default, 1000000);
  assert.match(proposed.why, /48,210|amount/);
  assert.ok(!proposed.assumed);
});

test('REQ-768: with the model failing, or silent on an input, the input is marked assumed', () => {
  for (const plan of [VCP.defaultPlanOf(UC, T48), VCP.planFrom(reply('not json'), T48), VCP.planFrom(reply({ drivers: [{ id: 'revenue_uplift', on: true, asks: [] }] }), T48)]) {
    const a = revenueAsk(plan);
    assert.equal(a.assumed, true);
    assert.match(a.why, /assumed: please confirm/);
  }
});

test('REQ-768 REQ-770 C47-CUJ-B-GAPS-G14: a spend or revenue input with no number and no data basis is flagged not known and carries no flat 1000000', () => {
  const spendAsk = (plan) => plan.drivers.find((d) => d.id === 'cost_cut').asks.find((a) => a.id === 'spend_per_year');
  for (const plan of [VCP.defaultPlanOf(UC, T48), VCP.planFrom(reply('not json'), T48), VCP.planFrom(reply({ drivers: [{ id: 'cost_cut', on: true, asks: [{ id: 'spend_per_year', source: 'estimate', default: 'abc' }] }] }), T48)]) {
    for (const a of [revenueAsk(plan), spendAsk(plan)]) {
      assert.notEqual(a.default, 1000000);
      assert.match(a.why, /not known: set it/);
    }
  }
});

// REQ-782 "Your adjustments": a percent always multiplies, an amount always adds; percents first, kind rows before total rows.
const BOTH = (patch = {}) => { const a = clone(ANSWERS); a.drivers.productivity.on = true; return { ...a, ...patch }; };
const row = (o) => ({ id: 'r1', name: 'Seasonality', how: 'pct', dir: 'up', value: 10, to: 'total', why: 'why', ...o });
const yOf = (answers, plan = PLAN) => VCP.yearlyOf(plan, answers);
const BASELINE_RISK = JSON.parse('{"yearly":{"verb":"AVOID RISK","period":"Per Year","estimated":false,"calculated":true,"currency":"USD","total":{"unit":"USD","amount":35000},"capped":false,"parts":[{"id":"risk_avoided","label":"Fraud avoided","verb":"AVOID RISK","amount":35000,"per_group":true,"inputs":[{"id":"incidents_per_year","label":"Incidents","kind":"count","source":"data","value":4000},{"id":"cost_per_incident","label":"Cost","kind":"money","source":"data","value":17.5},{"id":"reduction_pct","label":"Prevented","kind":"pct","source":"estimate","value":50}]}],"groups":{"grouping_label":"By region","covered":2,"of":2},"case_noun":"fraud case","attribution_pct":100,"tuned_from_data":true,"check":{"outside":"low","usd":35000,"band":{"min":100000,"max":100000000,"currency":"USD"},"driver":{"id":"risk_avoided","label":"Fraud avoided","amount":35000},"reason":"Check the numbers: $35K a year is under $100K, the bottom of the usual range for one use case."}}}');
const BASELINE_PROD = JSON.parse('{"yearly":{"verb":"REDUCE COST","period":"Per Year","estimated":false,"calculated":true,"currency":"USD","total":{"unit":"USD","amount":100000},"capped":false,"parts":[{"id":"productivity","label":"Productivity","verb":"REDUCE COST","amount":100000,"per_group":false,"inputs":[{"id":"headcount","label":"People","kind":"count","source":"estimate","value":10},{"id":"cost_per_person_year","label":"Cost","kind":"money","source":"estimate","value":100000},{"id":"gain_pct","label":"Gain","kind":"pct","source":"estimate","value":10}]}],"groups":{"grouping_label":"By region","covered":2,"of":2},"case_noun":"fraud case","attribution_pct":100,"tuned_from_data":true,"check":{"outside":null,"usd":100000,"band":{"min":100000,"max":100000000,"currency":"USD"},"driver":{"id":"productivity","label":"Productivity","amount":100000},"reason":""}}}');
const prodOnly = (patch = {}) => { const a = clone(ANSWERS); a.drivers.risk_avoided.on = false; a.drivers.productivity.on = true; return { ...a, ...patch }; };

test('WZ1-A: kind rows (pct then amt) change the part, keep base_amount, and move the total by the credit share', () => {
  const rows = [row({ id: 'a', how: 'amt', dir: 'up', value: 5000, to: 'risk_avoided' }), row({ id: 'b', how: 'pct', dir: 'down', value: 10, to: 'risk_avoided' })];
  const y = yOf(withAnswers({ attribution_pct: 50, adjustments: rows })).yearly;
  const part = y.parts.find((p) => p.id === 'risk_avoided');
  assert.equal(part.base_amount, 35000);
  assert.equal(part.amount, 35000 * 0.9 + 5000);
  assert.equal(y.total.amount, ((35000 * 0.9 + 5000) * 50) / 100);
  assert.equal(yOf(BOTH({ adjustments: rows })).yearly.parts.find((p) => p.id === 'productivity').base_amount, undefined);
});

test('WZ1-B: the order of the rows does not change the result', () => {
  const rows = [row({ id: 'a', how: 'amt', dir: 'up', value: 5000, to: 'risk_avoided' }), row({ id: 'b', how: 'pct', dir: 'down', value: 10, to: 'risk_avoided' }),
    row({ id: 'c', how: 'amt', dir: 'down', value: 1000 }), row({ id: 'd', how: 'pct', dir: 'up', value: 10, to: 'productivity' })];
  const fwd = yOf(BOTH({ adjustments: rows })).yearly;
  const rev = yOf(BOTH({ adjustments: [...rows].reverse() })).yearly;
  const byId = (y) => ({ ...y, adjustments: [...y.adjustments].sort((p, q) => p.id.localeCompare(q.id)) });
  assert.deepEqual(byId(rev), byId(fwd));
});

test('WZ1-C: total rows give (before * 1.1) - 1000 and before_adjustments is the total without them', () => {
  const y = yOf(BOTH({ adjustments: [row({ how: 'amt', dir: 'down', value: 1000, id: 'x' }), row()] })).yearly;
  assert.equal(y.total.amount, 135000 * 1.1 - 1000);
  assert.equal(y.before_adjustments, yOf(BOTH({ adjustments: [] })).yearly.total.amount);
  assert.equal(y.before_adjustments, 135000);
});

test('WZ1-D: kind rows apply before total rows', () => {
  const y = yOf(withAnswers({ adjustments: [row({ how: 'amt', dir: 'up', value: 10000, to: 'risk_avoided', id: 'k' }), row()] })).yearly;
  assert.equal(y.total.amount, 49500);
  assert.notEqual(y.total.amount, 48500);
});

test('WZ1-E: yearly.adjustments lists applied rows with signed amounts; ignored rows are absent', () => {
  const rows = [row({ id: 'k', name: ' Fees ', how: 'amt', dir: 'down', value: 2000, to: 'risk_avoided', why: ' because ' }), row({ id: 't' }),
    row({ id: 'e', name: '  ' }), row({ id: 'z', value: 0 }), row({ id: 'off', to: 'productivity', how: 'amt', value: 5 })];
  const y = yOf(withAnswers({ adjustments: rows })).yearly;
  assert.deepEqual(y.adjustments.map((r) => [r.id, r.name, r.why, r.amount]), [['k', 'Fees', 'because', -2000], ['t', 'Seasonality', 'why', 3300]]);
  assert.equal(y.total.amount, 33000 * 1.1);
});

test('WZ1-F: a bad row is an errors.adjustments message', () => {
  const bad = [{ how: 'x' }, { dir: 'x' }, { value: -1 }, { how: 'pct', dir: 'down', value: 150 }, { to: 'nope' }];
  for (const patch of bad) {
    const got = yOf(withAnswers({ adjustments: [row(patch)] }));
    assert.match(got.errors.adjustments, /Seasonality/, JSON.stringify(patch));
    assert.equal(got.yearly, undefined);
  }
  assert.ok(yOf(withAnswers({ adjustments: Array.from({ length: 21 }, (_, i) => row({ id: `r${i}` })) })).errors.adjustments);
  assert.ok(yOf(withAnswers({ adjustments: 'nope' })).errors.adjustments);
  assert.equal(yOf(withAnswers({ adjustments: Array.from({ length: 20 }, (_, i) => row({ id: `r${i}`, value: 1 })) })).errors, undefined);
});

test('WZ1-G (REQ-UPG-01): answers with no adjustments, or [], give the output captured from e4e3cfd54', () => {
  for (const patch of [{}, { adjustments: [] }]) {
    assert.deepEqual(yOf(withAnswers(patch)), BASELINE_RISK);
    assert.deepEqual(yOf(prodOnly(patch)), BASELINE_PROD);
  }
  const y = yOf(withAnswers({ adjustments: [] })).yearly;
  assert.ok(!('adjustments' in y) && !('before_adjustments' in y));
});

test('WZ1-H: a capped total scales the adjustment amounts with the parts', () => {
  const rows = [row({ id: 'k', how: 'amt', dir: 'up', value: 40000, to: 'risk_avoided' }), row({ id: 't', how: 'amt', dir: 'up', value: 40000 })];
  const plan = { ...clone(PLAN), business_revenue: 60000 };
  const y = yOf(withAnswers({ adjustments: rows }), plan).yearly;
  assert.equal(y.capped, true);
  assert.equal(y.total.amount, 60000);
  const k = 60000 / 115000;
  assert.deepEqual(y.adjustments.map((r) => r.amount), [Math.round(40000 * k * 100) / 100, Math.round(40000 * k * 100) / 100]);
  assert.equal(y.parts.find((p) => p.id === 'risk_avoided').amount, Math.round(75000 * k * 100) / 100);
});

// C70-CASEPLAN-400: the model's `status != "null"` (the word as text) read a DATE column as a date and failed the whole plan; it means "has a value".
test('a model filter that compares with the word null means is_not_null (!=) or no filter (other ops), never a value', () => {
  const planWith = (op, value, column = 'event_date') => VCP.planFrom(reply({ case_filter: { column, op, value }, groupings: [{ column: 'region', label: 'r' }], metrics: [], drivers: [] }), COLUMNS);
  assert.deepEqual(planWith('!=', 'null').case_filter, { column: 'event_date', op: 'is_not_null', value: null });
  assert.deepEqual(planWith('!=', 'NULL').case_filter, { column: 'event_date', op: 'is_not_null', value: null });
  assert.equal(planWith('=', 'null').case_filter, null);
  assert.equal(planWith('>', 'None').case_filter, null);
  assert.deepEqual(planWith('=', 'open', 'status').case_filter, { column: 'status', op: '=', value: 'open' });
  const sql = VCP.groupedSql({ statement: (_s, fn) => fn({}), previewFrom: (t) => t }, [], planWith('=', 'null'), 'c.s.t', 'event_date');
  assert.ok(!/'null'/i.test(JSON.stringify(sql)), 'no null word is bound as a value');
});

// REQ-067: groups that are currencies are never added as one mixed sum; each group's money is converted into the answer currency first.
test('REQ-067 currency groups: EUR money is converted to the answer currency before the groups are added', () => {
  const { AVERAGE_PER_USD } = require('../lib/fxRates');
  const plan = clone(PLAN);
  plan.grouping = 'currency_code';
  plan.groupings = [{ column: 'currency_code', label: 'By currency' }];
  plan.groups = [{ g: 'EUR', records_per_year: 1000, metrics: { avg_amount: 10 } }, { g: 'USD', records_per_year: 1000, metrics: { avg_amount: 10 } }];
  const eurInUsd = 1 / AVERAGE_PER_USD.EUR;
  const want = 5000 + 5000 * eurInUsd;
  const usd = VCP.yearlyOf(plan, withAnswers({ grouping: 'currency_code' }));
  assert.equal(usd.errors, undefined);
  assert.ok(Math.abs(usd.yearly.total.amount - want) < 0.05, `${usd.yearly.total.amount} vs ${want}`);
  assert.ok(usd.yearly.total.amount > 10000, 'not the raw mixed sum of 10,000');
  const part = usd.yearly.parts.find((p) => p.id === 'risk_avoided');
  assert.ok(Math.abs(part.inputs.find((i) => i.id === 'cost_per_incident').value - (10 + 10 * eurInUsd) / 2) < 0.01);
  // a count is never converted, and a non-currency grouping is untouched
  assert.equal(part.inputs.find((i) => i.id === 'incidents_per_year').value, 2000);
  assert.equal(VCP.yearlyOf(PLAN, ANSWERS).yearly.total.amount, 35000);
});
