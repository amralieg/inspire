// REQ-1541 (Amr 20 Dec): "too many text in the value wizard, keepo same calculation details but present it better".
// Acceptance: per value-wizard step the visible word count drops to at most 50% of the origin/dev count, and the calculation is unchanged.
// Words are counted on the step body: the closest ancestor of the step question that also holds the step's [data-wizard-page] (the left rail and
// header are not part of a step). Fixture: valueWizardSupport PLAN, three drivers on, one economic factor.
// ORIGIN_DEV counts measured on origin/dev e54411787 (21 Dec 2026), key = the first data-wizard-page of the step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, mountWizard, next, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const ORIGIN_DEV = { data: 134, kinds: 92, 'driver:risk_avoided': 169, 'driver:time_saved': 195, 'driver:revenue_uplift': 142, factors: 124,
  adjustments: 210, 'economics:ramp': 105, 'story:draft': 167, terms: 187 };
const require = createRequire(import.meta.url);
const DISCLAIMER = require('../../../backend/lib/valueDisclaimer.json').full;
const words = (t) => t.split(/\s+/).filter(Boolean).length;
const factor = { id: 'seasonality', label: 'Seasonal demand', why: 'Outside signals move revenue.', likely_pct: 3, min_pct: -10, max_pct: 10 };

test('REQ-1541: every value-wizard step shows at most half the words it showed on origin/dev', async () => {
  const plan = { ...PLAN, economic_factors: [factor] };
  const { ui, card, page } = await openCard(mountWizard({ planReply: { plan } }));
  const counts = {};
  try {
    const dialog = await openWizard(page, card);
    for (let i = 0; i < 24; i += 1) {
      await dialog.locator('[data-wizard-page]').first().waitFor();
      const at = await dialog.locator('[data-wizard-page]').first().getAttribute('data-wizard-page');
      if (!['data', 'kinds'].includes(at) && !at.startsWith('scope:')) await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
      const { text, later } = await dialog.evaluate((d) => {
        const pg = d.querySelector('[data-wizard-page]'); const q = d.querySelector('[data-step-question]');
        let el = q || pg;
        while (el && el.parentElement && !(el.contains(pg) && (!q || el.contains(q)))) el = el.parentElement;
        const body = el || d;
        const later = [...body.querySelectorAll('[data-story-summary], details[data-story-fold] > summary')].map((n) => n.innerText).join(' ');
        return { text: body.innerText, later };
      });
      counts[at] = words(text) - (text.replace(/\s+/g, ' ').includes(DISCLAIMER) ? words(DISCLAIMER) : 0)
        - (at === 'story:draft' ? words(later) : 0);
      const rampFold = dialog.locator('[data-story-fold="ramp-cost"]');
      if (await rampFold.count()) {
        await rampFold.locator('summary').click();
        counts['economics:ramp'] = words(await rampFold.locator('[data-wizard-page="economics:ramp"]').innerText());
        await rampFold.locator('summary').click();
      }
      if (at === 'terms') break;
      await next(dialog);
    }
  } finally { await ui.close(); }
  const over = Object.entries(ORIGIN_DEV).filter(([step, dev]) => !(step in counts) || counts[step] > Math.floor(dev / 2))
    .map(([step, dev]) => `${step}: ${counts[step] ?? 'step missing'} words, limit ${Math.floor(dev / 2)} (origin/dev ${dev})`);
  assert.deepEqual(over, [], 'steps above 50% of the origin/dev word count');
});

// The calculation guard: fixed inputs give the exact values origin/dev computes. This passes on dev and must keep passing, so the
// redesign only changes how the numbers are presented. Pure functions: the 3-year projection and the sample-to-year scaling.
const { projectionOf } = require('../../../backend/lib/valueProjection');
const { extrapolate, yearlyOf } = require('../../../backend/lib/valueYearly');

test('REQ-1541 calculation unchanged: the 3-year projection gives the same numbers for fixed inputs', () => {
  assert.deepEqual(projectionOf({ gross: { low: 80000, likely: 100000, high: 130000 }, ramp_pct: [30, 60, 100], build_cost: 50000, run_cost_per_year: 10000 }), {
    years: [{ year: 1, low: 24000, likely: 30000, high: 39000 }, { year: 2, low: 48000, likely: 60000, high: 78000 }, { year: 3, low: 80000, likely: 100000, high: 130000 }],
    gross_3y: 190000, cost_3y: 80000, net_3y: 110000, roi_3y: 1.38, payback_months: 20, gross_only: false,
  });
  assert.deepEqual(projectionOf({ gross: { likely: 90000 } }), {
    years: [{ year: 1, low: 36000, likely: 36000, high: 36000 }, { year: 2, low: 72000, likely: 72000, high: 72000 }, { year: 3, low: 90000, likely: 90000, high: 90000 }],
    gross_3y: 198000, cost_3y: 0, net_3y: 198000, roi_3y: null, payback_months: null, gross_only: true,
  });
});

test('REQ-1541 calculation unchanged: a sample scales to a year the same way', () => {
  assert.equal(extrapolate({ amount: 2500, sampled: 250, eligible: 12000, days: 90 }), 486666.6666666666);
  assert.deepEqual(yearlyOf({ entries: [{ kind: 'money', unit: 'USD', amount: 1000 }, { kind: 'money', unit: 'EUR', amount: 100 }], sampled: 100, eligible: 10000, days: 90,
    kpi: { name: 'revenue', direction: 'increase' } }), {
    verb: 'INCREASE REVENUE', period: 'Per Year', estimated: true,
    entries: [{ kind: 'money', unit: 'USD', amount: 405555.55555555556 }, { kind: 'money', unit: 'EUR', amount: 40555.555555555555 }],
    basis: { sampled_records: 100, eligible_records: 10000, days: 90 },
  });
});
