// REQ-594a: the formula follows the inputs (a changed answer changes the formula and the preview key, so the footer/bar refreshes).
// REQ-594c: brand perception and external factor are their own wizard pages when ticked (the real mechanism: driver pages), the market
// page only when factors apply.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { totalFormulaOf } from '../src/lib/valueModel.js';
import { driversOn, answersKey, showsFactors } from '../src/lib/valueWizard.js';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

const PLAN = {
  case_noun: 'record', groups: [{ g: 'A', records_per_year: 5000 }],
  drivers: [
    { id: 'time_saved', label: 'Time saved', verb: 'REDUCE COST' },
    { id: 'brand_perception', label: 'Brand perception', verb: 'GROW REVENUE' },
    { id: 'external_factor', label: 'External factor', verb: 'GROW REVENUE' },
  ],
  economic_factors: [],
};
const answers = (over = {}, attribution_pct = 100) => ({
  currency: 'USD', attribution_pct,
  drivers: { time_saved: { on: true }, brand_perception: { on: false }, external_factor: { on: false }, ...over },
});
const yearly = (parts) => ({ currency: 'USD', total: { unit: 'USD', amount: parts.reduce((s, p) => s + p.amount, 0) }, parts });

test('REQ-594a: changing an input changes the formula (credit share, a ticked kind, the amount) and the preview key', () => {
  const y1 = yearly([{ id: 'time_saved', amount: 100000 }]);
  const base = totalFormulaOf({ plan: PLAN, answers: answers(), yearly: y1 }).text;
  assert.notEqual(totalFormulaOf({ plan: PLAN, answers: answers({}, 60), yearly: y1 }).text, base, 'credit share moves the formula');
  const withBrand = totalFormulaOf({ plan: PLAN, answers: answers({ brand_perception: { on: true } }), yearly: yearly([{ id: 'time_saved', amount: 100000 }, { id: 'brand_perception', amount: 40000 }]) }).text;
  assert.match(withBrand, /Brand perception/);
  assert.doesNotMatch(base, /Brand perception/);
  assert.notEqual(totalFormulaOf({ plan: PLAN, answers: answers(), yearly: yearly([{ id: 'time_saved', amount: 250000 }]) }).text, base, 'a new preview amount moves the total');
  assert.notEqual(answersKey(answers({}, 60)), answersKey(answers()), 'the preview refetches when an input changes');
  assert.match(read('../src/components/valueWizard/usePreview.js'), /const key = plan && answers \? `\$\{plan\.grouping\}\|\$\{answersKey\(answers\)\}` : ''/, 'the preview is keyed on the answers');
});

test('REQ-594c: a ticked brand perception or external factor is its own driver page; unticked adds none', () => {
  assert.deepEqual(driversOn(PLAN, answers()).map((d) => d.id), ['time_saved']);
  assert.deepEqual(driversOn(PLAN, answers({ brand_perception: { on: true } })).map((d) => d.id), ['time_saved', 'brand_perception']);
  assert.deepEqual(driversOn(PLAN, answers({ external_factor: { on: true } })).map((d) => d.id), ['time_saved', 'external_factor']);
  const dialog = read('../src/components/CalculateValueDialog.jsx');
  assert.match(dialog, /driversOn\(plan, answers\)\.map\(\(d\) => `driver:\$\{d\.id\}`\)/, 'each ticked kind adds a driver page');
});

test('REQ-594c: the market page (economic impact) shows only when a revenue kind is ticked and factors exist', () => {
  const plan = { ...PLAN, economic_factors: [{ id: 'inflation', label: 'Inflation', likely_pct: 3, min_pct: 1, max_pct: 5 }] };
  assert.equal(showsFactors(plan, answers()), false, 'no revenue kind ticked: no market page');
  assert.equal(showsFactors(plan, answers({ brand_perception: { on: true } })), true, 'a revenue-growing kind ticked with factors: market page');
  assert.equal(showsFactors(PLAN, answers({ brand_perception: { on: true } })), false, 'no factors: no market page');
  assert.match(read('../src/components/CalculateValueDialog.jsx'), /\.\.\.\(market \? \['market'\] : \[\]\)/);
});
