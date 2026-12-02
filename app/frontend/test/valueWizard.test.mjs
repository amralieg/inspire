// REQ-436: the wizard's pure helpers, and a guard that no value formula lives in the browser (D1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { sliderRange, reviewLineOf, reviewCovers, likelyLineOf } from '../src/lib/valueWizard.js';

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
  assert.match(line, /\$326\.8K/);
  assert.equal(line, 'Databricks AI reviewed $600K a year; the saved value of $326.8K has not been reviewed.');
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
