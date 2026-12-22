import test from 'node:test';
import assert from 'node:assert/strict';
import { bodyOf } from '../src/lib/valueWizard.js';

const plan = (revenueOn) => ({ drivers: [{ id: 'revenue_uplift', verb: 'GROW REVENUE', asks: [] }, { id: 'risk_avoided', verb: 'AVOID RISK', asks: [] }],
  economic_factors: [{ id: 'cpi', label: 'Consumer index', likely_pct: 3, min_pct: -5, max_pct: 5 }], _on: revenueOn });
const answers = (revenueOn) => ({ drivers: { revenue_uplift: { on: revenueOn, inputs: {} }, risk_avoided: { on: true, inputs: {} } },
  economic_factors: { cpi: { on: true, pct: 3 } }, economic_trend: { on: true, option: 'up' }, tune_from_data: true });

test('with no revenue kind on, no market factor or trend is sent ticked', () => {
  const sent = bodyOf(plan(false), answers(false)).answers;
  assert.equal(sent.economic_factors.cpi.on, false);
  assert.equal(sent.economic_trend.on, false);
});

test('with a revenue kind on, the ticked factor and trend are sent as chosen', () => {
  const sent = bodyOf(plan(true), answers(true)).answers;
  assert.equal(sent.economic_factors.cpi.on, true);
  assert.equal(sent.economic_trend.on, true);
});
