// REQ-594a/b/c/f/g: the value model the dialog draws: the live formula of the whole total, the data volume term, the Y1-Y3 projection
// with CAPEX and OPEX, RAG thresholds and the chart set picked from the use case's own value kinds. One pure module: src/lib/valueModel.js.
import test from 'node:test';
import assert from 'node:assert/strict';

let M = null;
let missing = '';
try { M = await import('../src/lib/valueModel.js'); } catch (err) { missing = err.message; }
const model = () => { assert.ok(M, `src/lib/valueModel.js is missing: ${missing}`); return M; };

const PLAN = {
  case_noun: 'record', groups: [{ g: 'A', records_per_year: 6000 }, { g: 'B', records_per_year: 4000 }, { g: 'C', records_per_year: 2000 }],
  drivers: [{ id: 'risk_avoided', label: 'Losses avoided', verb: 'AVOID RISK' }, { id: 'time_saved', label: 'Time saved', verb: 'REDUCE COST' },
    { id: 'revenue_uplift', label: 'Revenue grown', verb: 'GROW REVENUE' }],
  economic_factors: [],
};
const ANSWERS = { currency: 'USD', attribution_pct: 80, drivers: { risk_avoided: { on: true }, time_saved: { on: true }, revenue_uplift: { on: false } } };
const yearlyOf = (parts) => ({ currency: 'USD', total: { unit: 'USD', amount: parts.reduce((s, p) => s + p.amount, 0) }, parts });
const YEARLY = yearlyOf([{ id: 'risk_avoided', label: 'Losses avoided', verb: 'AVOID RISK', amount: 1.2e6 }, { id: 'time_saved', label: 'Time saved', verb: 'REDUCE COST', amount: 300000 }]);

test('T-594-a-01: the total formula names every ticked kind, the credit share and ends with the total', () => {
  const { text, terms } = model().totalFormulaOf({ plan: PLAN, answers: ANSWERS, yearly: YEARLY });
  assert.match(text, /Losses avoided/);
  assert.match(text, /Time saved/);
  assert.doesNotMatch(text, /Revenue grown/, 'an unticked kind is not in the formula');
  assert.match(text, /80%/, 'the credit share is a term');
  assert.match(text, /= \$1\.5M a year$/);
  assert.ok(terms.length >= 3);
});

test('T-594-a-02: before any preview the formula still shows its terms and says Not set, never an old amount', () => {
  const { text } = model().totalFormulaOf({ plan: PLAN, answers: ANSWERS, yearly: null });
  assert.match(text, /Losses avoided/);
  assert.match(text, /= Not set$/);
});

test('T-594-b-01: the volume a year is a term read from the data (the COUNT over the use case table)', () => {
  const { terms } = model().totalFormulaOf({ plan: PLAN, answers: ANSWERS, yearly: YEARLY });
  const volume = terms.find((t) => t.id === 'volume');
  assert.ok(volume, 'a volume term');
  assert.equal(volume.value, 12000);
  assert.equal(volume.source, 'data');
  const none = model().totalFormulaOf({ plan: { ...PLAN, groups: [] }, answers: ANSWERS, yearly: YEARLY }).terms.find((t) => t.id === 'volume');
  assert.equal(none?.source, 'assumption', 'no table rows: the volume is a default assumption and says so');
});

test('RC11K3-K04-01: the yearly volume says it is scaled up and from how much data, so it is not mistaken for the rows read', () => {
  const { terms } = model().totalFormulaOf({ plan: { ...PLAN, days: 90 }, answers: ANSWERS, yearly: YEARLY });
  assert.equal(terms.find((t) => t.id === 'volume').label, '12,000 records a year (scaled from 3 months of data)');
  assert.equal(model().totalFormulaOf({ plan: PLAN, answers: ANSWERS, yearly: YEARLY }).terms[0].label, '12,000 records a year');
});

test('T-594-c-01: economy, brand and external factor pages are added only when they apply', () => {
  const { extraStepsOf } = model();
  assert.deepEqual(extraStepsOf(PLAN, ANSWERS), []);
  const plan = { ...PLAN, economic_factors: [{ id: 'inflation' }], drivers: [...PLAN.drivers, { id: 'brand_perception', label: 'Brand', verb: 'GROW REVENUE' }],
    external_factors: [{ id: 'campaign', label: 'New ad campaign' }] };
  assert.deepEqual(extraStepsOf(plan, ANSWERS), ['economy', 'brand', 'external']);
});

test('T-594-f-01: Y1-Y3 rows split CAPEX (build, year 1) from OPEX (run, every year) and give the net', () => {
  const projection = { years: [{ year: 1, likely: 400000 }, { year: 2, likely: 800000 }, { year: 3, likely: 1000000 }] };
  const rows = model().projectionRows(projection, { build_cost: 150000, run_cost_per_year: 50000 });
  assert.deepEqual(rows.map((r) => r.year), [1, 2, 3]);
  assert.deepEqual(rows.map((r) => r.capex), [150000, 0, 0]);
  assert.deepEqual(rows.map((r) => r.opex), [50000, 50000, 50000]);
  assert.deepEqual(rows.map((r) => r.net), [200000, 750000, 950000]);
  assert.deepEqual(model().projectionRows(projection, {}).map((r) => r.capex + r.opex), [0, 0, 0], 'no costs typed: gross only');
});

test('T-594-g-01: RAG thresholds for payback, 3-year ROI, an amount against its plausible range and the share read from data', () => {
  const { ragOf } = model();
  assert.deepEqual([ragOf('payback', 9), ragOf('payback', 18), ragOf('payback', 30), ragOf('payback', null)], ['green', 'amber', 'red', 'red']);
  assert.deepEqual([ragOf('roi', 1.5), ragOf('roi', 0.2), ragOf('roi', -0.1)], ['green', 'amber', 'red']);
  const range = { low: 100000, high: 2000000 };
  assert.deepEqual([ragOf('amount', 500000, range), ragOf('amount', 3000000, range), ragOf('amount', 9000000, range), ragOf('amount', 60000, range)],
    ['green', 'amber', 'red', 'amber']);
  assert.deepEqual([ragOf('data_share', 0.6), ragOf('data_share', 0.3), ragOf('data_share', 0.1)], ['green', 'amber', 'red']);
});

test('T-594-g-02: the chart set follows the use case value kinds: same input, same set; a different leading kind, a different lead chart', () => {
  const { chartSetOf } = model();
  const risk = chartSetOf({ plan: PLAN, yearly: YEARLY });
  assert.deepEqual(chartSetOf({ plan: PLAN, yearly: YEARLY }), risk, 'deterministic, never a random pick');
  assert.equal(risk[0], 'loss_curve');
  const grow = chartSetOf({ plan: PLAN, yearly: yearlyOf([{ id: 'revenue_uplift', verb: 'GROW REVENUE', amount: 2e6 }, { id: 'time_saved', verb: 'REDUCE COST', amount: 1e5 }]) });
  assert.equal(grow[0], 'ramp_curve');
  const cost = chartSetOf({ plan: PLAN, yearly: yearlyOf([{ id: 'time_saved', verb: 'REDUCE COST', amount: 2e6 }]) });
  assert.equal(cost[0], 'cost_waterfall');
  for (const set of [risk, grow, cost]) assert.ok(set.includes('projection_bars'), 'every set has the Y1-Y3 projection');
  assert.ok(risk.includes('parts_bars'), 'more than one kind: the parts chart is in the set');
  assert.ok(!cost.includes('parts_bars'), 'one kind: no parts chart');
});

// C86-VALUE-RECORDS0: the record count is unknown until the scope is counted or the plan arrives; the formula never says 0 in between.
test('C86-VALUE-RECORDS0: an unknown record count is null and "Not set", never 0', () => {
  const noPlan = { case_noun: 'record', groups: [], drivers: [] };
  const { terms, text } = model().totalFormulaOf({ plan: noPlan, answers: { drivers: {} }, yearly: null });
  assert.equal(terms[0].value, null);
  assert.equal(terms[0].label, 'Not set');
  assert.doesNotMatch(text, /^0 /);
  assert.equal(model().totalFormulaOf({ plan: noPlan, answers: { drivers: {}, scope: { rows_after: 50 } }, yearly: null }).terms[0].label, '50 records in scope');
});
