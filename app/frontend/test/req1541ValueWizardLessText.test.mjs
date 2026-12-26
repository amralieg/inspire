// REQ-1541: "too many text in the value wizard, keep the same calculation details but present it better".
// Fail-first (before option A, D-C123-1): each wizard step opened with 26 to 51 words. Now at most half, and the same inputs give the same value.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const src = (f) => readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8');
const require = createRequire(import.meta.url);
const calc = require('../../backend/lib/valueDriversCalc.js');
const { projectionOf } = require('../../backend/lib/valueProjection.js');

// Words on origin/dev before option A, per step (same table as req1540ValuePage.ui.test.mjs).
const BASE = { data: 50, kinds: 42, kind: 26, market: 43, outside: 43, adjustments: 46, economics: 51, story: 42, save: 39 };
const wordsOf = (file, i) => {
  const m = [...src(file).matchAll(/<StepQuestion\s+(.*?)\/>/gs)][i][1];
  return 2 + ['question', 'explainer', 'example'].reduce((n, k) => {
    const mm = m.match(new RegExp(`${k}=(?:"([^"]*)"|\\{\`([^\`]*)\`\\})`));
    return n + (mm ? (mm[1] ?? mm[2]).replace(/\$\{[^}]*\}/g, 'x').split(/\s+/).filter(Boolean).length : 0);
  }, 0);
};
const foldWords = (id, intro = '') => src('value/StepStory.jsx').match(new RegExp(`<Fold id="${id}" title="([^"]*)"`))[1].split(/\s+/).length + intro.split(/\s+/).filter(Boolean).length;
const rampIntro = () => src('value/StepEconomics.jsx').match(/<p className="text-sm text-text-secondary">([^<]*)<\/p>/)[1];
const NOW = () => ({
  ...Object.fromEntries(['data', 'market', 'adjustments', 'story'].map((k, i) => [k, wordsOf('CalculateValueDialog.jsx', i)])),
  outside: foldWords('market-data'), economics: foldWords('ramp-cost', rampIntro()),
  kinds: wordsOf('valueWizard/Steps.jsx', 0), kind: wordsOf('valueWizard/Steps.jsx', 1), save: wordsOf('valueWizard/StepSave.jsx', 0),
});

test('REQ-1541 must-fail: every wizard step shows at most half the words it showed before', () => {
  const now = NOW();
  for (const [k, base] of Object.entries(BASE)) assert.ok(now[k] * 2 <= base, `${k}: ${now[k]} words now, ${base} before`);
});
test('REQ-1541 must-keep: the same inputs give the same value as before', () => {
  assert.equal(calc.amountOf('time_saved', { events_per_year: 8000, people: 2, hours_saved: 0.5, cost_per_hour: 40 }), 320000);
  const p = projectionOf({ gross: { likely: 207889 }, ramp_pct: [40, 70, 100], build_cost: 120000, run_cost_per_year: 20000 });
  assert.equal(p.gross_3y, 436567); assert.equal(p.net_3y, 256567); assert.equal(p.payback_months, 18);
});
