import test from 'node:test';
import assert from 'node:assert/strict';
import { factorsOf, showsFactors } from '../src/lib/valueWizard.js';

const f = (id, extra = {}) => ({ id, label: id, likely_pct: 2, min_pct: -4, max_pct: 4, ...extra });
const revenue = { drivers: { revenue_uplift: { on: true } } };

test('a factor with no usable bounds or a repeated id never becomes a card', () => {
  const plan = { economic_factors: [f('cpi'), f('cpi'), f('csat', { min_pct: null }), f('', {}), f('fx', { max_pct: 'x' }), f('mix')] };
  assert.deepEqual(factorsOf(plan).map((x) => x.id), ['cpi', 'mix']);
});

test('at most six factor cards are offered, in the AI order', () => {
  const plan = { economic_factors: Array.from({ length: 9 }, (_, i) => f(`f${i}`)) };
  assert.deepEqual(factorsOf(plan).map((x) => x.id), ['f0', 'f1', 'f2', 'f3', 'f4', 'f5']);
});

test('the step shows when a revenue kind is on and a usable factor exists', () => {
  const plan = { drivers: [{ id: 'revenue_uplift', verb: 'GROW REVENUE' }], economic_factors: [f('cpi')] };
  assert.equal(showsFactors(plan, revenue), true);
  assert.equal(showsFactors({ ...plan, economic_factors: [f('cpi', { min_pct: null })] }, revenue), false);
});
