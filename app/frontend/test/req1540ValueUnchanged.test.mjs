// REQ-1540, REQ-1541: the plain-language wizard and value page change how a value is shown, never how it is computed.
// The same inputs give the same figures as before this change (pinned below), and no file of the calculation libraries was touched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const calc = require('../../backend/lib/valueDriversCalc.js');
const { projectionOf } = require('../../backend/lib/valueProjection.js');

test('REQ-1540 a driver amount for fixed inputs is the same number as before', () => {
  assert.equal(calc.amountOf('time_saved', { events_per_year: 8000, people: 2, hours_saved: 0.5, cost_per_hour: 40 }), 320000);
});

test('REQ-1540 the three-year projection for fixed inputs is the same as before', () => {
  assert.deepEqual(projectionOf({ gross: { likely: 207889 }, ramp_pct: [40, 70, 100], build_cost: 120000, run_cost_per_year: 20000 }), {
    years: [{ year: 1, low: 83156, likely: 83156, high: 83156 }, { year: 2, low: 145522, likely: 145522, high: 145522 }, { year: 3, low: 207889, likely: 207889, high: 207889 }],
    gross_3y: 436567, cost_3y: 180000, net_3y: 256567, roi_3y: 1.43, payback_months: 18, gross_only: false,
  });
});

test('REQ-1540 no value calculation file under backend/lib or frontend/src/lib differs from the reviewed base', () => {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', cwd: new URL('../../', import.meta.url).pathname }).trim();
  let base;
  try { base = git('merge-base', 'HEAD', 'origin/scratch/c122b9'); } catch { return; } // a checkout without that branch cannot compare
  const changed = git('diff', '--name-only', base, 'HEAD', '--', 'backend/lib', 'frontend/src/lib').split('\n').filter((f) => /value/i.test(f));
  assert.deepEqual(changed, []);
});
