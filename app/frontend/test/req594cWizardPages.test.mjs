import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wizardPagesOf } from '../src/lib/valueWizard.js';

const base = { case_noun: 'record', groups: [], economic_factors: [], drivers: [
  { id: 'risk_avoided', label: 'Losses avoided', verb: 'AVOID RISK', asks: [] },
  { id: 'revenue_uplift', label: 'Revenue grown', verb: 'GROW REVENUE', asks: [] },
  { id: 'brand_perception', label: 'Brand perception', verb: 'GROW REVENUE', asks: [] }] };
const on = (...ids) => ({ drivers: Object.fromEntries(['risk_avoided', 'revenue_uplift', 'brand_perception'].map((i) => [i, { on: ids.includes(i) }])) });
const withFactors = { ...base, economic_factors: [{ id: 'inflation', min_pct: 0, max_pct: 5, likely_pct: 2 }], economic_trend: { options: [{ id: 'flat', pct: 1 }], likely: 'flat' } };

test('REQ-594c: no brand perception page and no market page when neither applies', () => {
  const pages = wizardPagesOf(base, on('risk_avoided'));
  assert.deepEqual(pages, ['data', 'kinds', 'driver:risk_avoided', 'adjustments', 'story', 'terms']);
});

test('REQ-594c: the brand perception page appears only once that kind is ticked', () => {
  assert.ok(!wizardPagesOf(base, on('risk_avoided')).includes('driver:brand_perception'));
  assert.ok(wizardPagesOf(base, on('risk_avoided', 'brand_perception')).includes('driver:brand_perception'));
});

test('REQ-594c: the market (external and economic factor) page appears only with factors and a revenue kind ticked', () => {
  assert.ok(!wizardPagesOf(withFactors, on('risk_avoided')).includes('market'), 'factors but no revenue kind');
  assert.ok(!wizardPagesOf(base, on('revenue_uplift')).includes('market'), 'revenue kind but no factors');
  assert.ok(wizardPagesOf(withFactors, on('revenue_uplift')).includes('market'));
});

test('REQ-594c: the dialog builds its pages from wizardPagesOf', () => {
  const src = readFileSync(new URL('../src/components/CalculateValueDialog.jsx', import.meta.url), 'utf8');
  assert.match(src, /wizardPagesOf\(plan, answers\)/);
});
