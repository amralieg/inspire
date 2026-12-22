import test from 'node:test';
import assert from 'node:assert/strict';
import { formulaBoxesOf } from '../src/lib/formulaBoxes.js';

test('REQ-773: the market box names every ticked factor with its own amount', () => {
  const plan = { drivers: [{ id: 'revenue_uplift', label: 'Revenue', verb: 'GROW REVENUE' }], economic_factors: [
    { id: 'brand_perception', label: 'Brand perception', likely_pct: 3, min_pct: 1, max_pct: 5 },
    { id: 'inflation', label: 'Inflation', likely_pct: 2, min_pct: 1, max_pct: 3 }] };
  const answers = { currency: 'USD', drivers: { revenue_uplift: { on: true } }, economic_factors: { brand_perception: { on: true }, inflation: { on: true } } };
  const yearly = { currency: 'USD', parts: [], total: { amount: 1 } };
  const real = { ...yearly, parts: [{ id: 'factor_brand_perception', amount: 1200 }, { id: 'factor_inflation', amount: 800 }] };
  const bs = formulaBoxesOf({ plan, answers, yearly: real, status: 'ok', current: 'story' });
  const m = bs.find((b) => b.id === 'market');
  assert.match(m.sub, /Brand perception \$1\.2K/);
  assert.match(m.sub, /Inflation.*800/);
});
