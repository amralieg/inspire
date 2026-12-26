// REQ-436: the wizard's pure helpers, and a guard that no value formula lives in the browser (D1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { factorsOf } from '../src/lib/valueFormula.js';
import { sliderRange, reviewLineOf, reviewCovers, likelyLineOf, recordsOf, keptPlanOf } from '../src/lib/valueWizard.js';

test('slider ranges: pct 0-100 step 1; hours max(8, 3x) step 0.25; count max(10, 3x) step 1; money 3x rounded', () => {
  assert.deepEqual(sliderRange('pct', 60), { min: 0, max: 100, step: 1 });
  assert.deepEqual(sliderRange('hours', 0.5), { min: 0, max: 8, step: 0.25 });
  assert.deepEqual(sliderRange('hours', 5), { min: 0, max: 20, step: 0.25 });
  assert.deepEqual(sliderRange('count', 1), { min: 0, max: 10, step: 1 });
  assert.deepEqual(sliderRange('count', 12), { min: 0, max: 50, step: 1 });
  assert.deepEqual(sliderRange('money', 45), { min: 0, max: 200, step: 1 });
  assert.deepEqual(sliderRange('money', 90000), { min: 0, max: 500000, step: 2500 });
});

test('a typed value above the range grows the slider max; a value inside keeps it', () => {
  // REQ-450 (D22): the max never jumps to the typed value; it extends with headroom. A percent stays at its own 100 max.
  assert.equal(sliderRange('pct', 60, 250).max, 100);
  assert.equal(sliderRange('pct', 60, 40).max, 100);
  assert.ok(sliderRange('money', 45, 100000).max > 100000);
});

test('no value formula lives in the browser wizard files', () => {
  const files = ['../src/lib/valueWizard.js', ...readdirSync(new URL('../src/components/valueWizard/', import.meta.url)).map((f) => `../src/components/valueWizard/${f}`)];
  assert.ok(files.length >= 4, 'the wizard components exist');
  for (const f of files) {
    const src = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /hours_before\s*-\s*hours_after/, f);
    assert.doesNotMatch(src, /\/\s*100\b/, `${f} divides by 100`);
    assert.doesNotMatch(src, /\bAMOUNTS\b/, f);
  }
});

test('RC2-W4-09: the review line never quotes a figure other than the value shown; the reviewed figure and the shown figure both come from the records', () => {
  const total = { unit: 'USD', amount: 326800 };
  const review = { approved: true, reason: 'About 537.6k of the value is finance time saved', amount: 600000 };
  const line = reviewLineOf(review, total);
  assert.doesNotMatch(line, /537\.6k/);
  assert.match(line, /\$600K/);
  assert.match(line, /\$327K/);
  assert.equal(line, 'Databricks AI reviewed $600K a year; the saved value of $327K has not been reviewed.');
  assert.equal(reviewCovers(review, total), false);
  assert.equal(reviewCovers({ ...review, amount: 327000 }, total), true);
  assert.equal(reviewCovers({ ...review, accepted_amount: 326800 }, total), true, 'T-VAL-05-a: the saved total the save stamped');
  assert.equal(reviewLineOf({ ...review, amount: 327000 }, total), 'Reviewed by Databricks AI: About 537.6k of the value is finance time saved');
  assert.equal(reviewLineOf(review), 'Reviewed by Databricks AI: About 537.6k of the value is finance time saved');
});

test('RC11-C-03: the likely-value line states the amount only; the model reason carries figures the dialog does not show', () => {
  const line = likelyLineOf({ amount: 150000, currency: 'USD', reason: 'within the anchor range with a 7.5% uplift' });
  assert.equal(line, 'Likely value (AI): $150K');
  assert.doesNotMatch(line, /7\.5%/);
});

test('RC11K5-K03b-02: every number of the brand and external kinds has its unit, no bare "1 Retention uplift (%)"', () => {
  const asks = ['customers_reached', 'value_per_customer', 'retention_uplift_pct', 'months_active'].map((id) => ({ id, label: id, source: 'estimate' }));
  const got = factorsOf({ id: 'brand_perception', asks }, { customers_reached: 10000, value_per_customer: 350, retention_uplift_pct: 1, months_active: 6 }, null, 'USD');
  assert.deepEqual(got.parts.map((t) => /\d/.test(t) && /[a-z%$]/i.test(t.replace(/\d|[.,\s]/g, ''))), [true, true, true, true]);
  assert.match(got.parts[2], /^1% /);
  assert.doesNotMatch(got.parts.join('|'), /\(%\)|_/);
});

test('RC11K5-K03b-01: the opening spinner says what it reads for, and the likely-value line names the credit share when it is not 100%', () => {
  const dialog = readFileSync(new URL('../src/components/CalculateValueDialog.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(dialog, /text="Reading your data\."/);
  assert.match(dialog, /data-wizard-page="data"[\s\S]{0,1500}data-likely-value/, 'the anchor shows on the opening Data page');
  assert.equal(likelyLineOf({ amount: 450000, currency: 'USD' }, 60), 'Likely value (AI): $450K; this use case earns 60% of it');
  assert.equal(likelyLineOf({ amount: 450000, currency: 'USD' }, 100), 'Likely value (AI): $450K');
});

test('ISS-C86-02: records a year is null when no group was counted, never 0, and honours excluded groups', () => {
  assert.equal(recordsOf({ case_noun: 'record' }, { excluded_groups: [] }), null);
  assert.equal(recordsOf({ groups: [] }, {}), null);
  const plan = { groups: [{ g: 'A', records_per_year: 3000 }, { g: 'B', records_per_year: 9000 }] };
  assert.equal(recordsOf(plan, { excluded_groups: [] }), 12000);
  assert.equal(recordsOf(plan, { excluded_groups: ['B'] }), 3000);
  assert.match(readFileSync(new URL('../src/components/valueWizard/Steps.jsx', import.meta.url), 'utf8'), /recordsOf\(plan, answers\) === null \? 'Not set'/);
});

test('REQ-473: the answers a person starts with and the body sent to the server carry no grouping, movement or sign choice', async () => {
  const { initialAnswers, bodyOf } = await import('../src/lib/valueWizard.js');
  const plan = { drivers: [{ id: 'revenue_uplift', on: true, asks: [] }], groups: [{ g: 'north', records_per_year: 10 }] };
  const sent = bodyOf(plan, initialAnswers(plan));
  assert.deepEqual(Object.keys({ ...sent, ...sent.answers }).filter((k) => /group_by|by_group|movement|sign|direction/i.test(k)), []);
});

test('REQ-472: the dialog title reads without a dangling "for" when the use case has no name', async () => {
  const { dialogTitleFor } = await import('../src/lib/valueLabels.js');
  assert.equal(dialogTitleFor('Churn watch'), 'Calculating Value at Stake for Churn watch');
  assert.equal(dialogTitleFor('  '), 'Calculating Value at Stake');
  assert.equal(dialogTitleFor(undefined), 'Calculating Value at Stake');
});

test('REQ-474: a likely value of zero is no estimate, so no likely line is shown', () => {
  assert.equal(likelyLineOf({ amount: 0, currency: 'USD' }), '');
  assert.equal(likelyLineOf({ amount: 150000, currency: 'USD' }).startsWith('Likely value (AI): '), true);
});

// REQ-472/REQ-474 (c85 walkdevE2): Recalculate on a value saved before the AI likely value asks for a new plan; a current plan is kept so the total does not move.
test('a saved plan without the AI likely value is not reopened: Recalculate asks for a new plan', () => {
  const old = { calculated: true, plan: { drivers: [{ id: 'a' }], groups: [{}] } };
  assert.equal(keptPlanOf(old), null);
  const current = { calculated: true, plan: { drivers: [{ id: 'a' }], groups: [{}], likely_value: { amount: 1, currency: 'USD' } } };
  assert.equal(keptPlanOf(current), current.plan);
  assert.equal(keptPlanOf({ ...current, calculated: false }), null);
  assert.equal(keptPlanOf(null), null);
});
