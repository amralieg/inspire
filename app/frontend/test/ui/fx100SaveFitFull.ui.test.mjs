// REQ-496b (FX-100): the Save step fits the dialog body with live-size content (5 drivers, 4 on, 4 inputs each), at 1440x900 and 1280x800.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, fakeYearly, goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const est = (id, label, kind, def) => ({ id, label, kind, source: 'estimate', default: def, why: 'A common first estimate.' });
const driver = (id, label, verb, on) => ({ id, label, verb, on, why: 'Because.', asks: [
  est(`${id}_a`, 'Cases handled every year', 'count', 12000), est(`${id}_b`, 'Cost of one case today', 'money', 450),
  est(`${id}_c`, 'Share the use case stops', 'pct', 35), est(`${id}_d`, 'Hours saved on each case', 'hours', 2.5)] });
const REVIEW = { approved: true, model: 'databricks-claude-opus-4-5', reason: 'The drivers sum to about 607,320 per year and that sits inside the anchor range, close to the likely value.' };
const LIVE_PLAN = { ...PLAN, review: REVIEW, drivers: [
  driver('risk_avoided', 'Losses avoided', 'AVOID RISK', true), driver('time_saved', 'Analyst time saved', 'REDUCE COST', true),
  driver('revenue_uplift', 'Customers kept', 'GROW REVENUE', true), driver('cost_cut', 'Fees avoided', 'REDUCE COST', true),
  driver('productivity', 'Team capacity freed', 'REDUCE COST', false)] };
// RC6-VAL-02: a live server answers the Y1-Y3 projection too; its chart sits on the Terms page and must not push the body into a scroll.
const PROJECTION = { years: [1, 2, 3].map((year) => ({ year, low: 145800 * year, likely: 145800 * year, high: 145800 * year })), payback_months: 8, roi_3y: 2.1 };
// The shared preview, plus the confidence a live server returns; registered first so it answers.
const mountLive = (app) => {
  app.post('/api/inspire/value/preview', (req, res) => res.json({ yearly: { ...fakeYearly(req.body), confidence: 'Medium', projection: PROJECTION } }));
  mountWizard({ planReply: { plan: LIVE_PLAN } })(app);
};


const HISTORY = [2, 1].map((version) => ({ version, saved_at: `2026-11-2${version}T10:00:00Z`, saved_by: 'amr@example.com', yearly: fakeYearly({ plan: LIVE_PLAN, answers: { drivers: {} } }), note: '' }));
const SAVED = { version: 2, saved_at: '2026-11-22T10:00:00Z', saved_by: 'amr@example.com', answers: { currency: 'USD', attribution_pct: 100, drivers: {}, story: {}, plan: LIVE_PLAN }, yearly: fakeYearly({ plan: LIVE_PLAN, answers: { drivers: {} } }) };
const mountFull = (app) => {
  app.post('/api/inspire/value/preview', (req, res) => res.json({ yearly: { ...fakeYearly(req.body), confidence: 'Medium', projection: PROJECTION } }));
  mountWizard({ planReply: { plan: LIVE_PLAN }, saved: SAVED, history: HISTORY })(app);
};

for (const [width, height] of [[1440, 900], [1280, 800]]) {
  test(`REQ-496b: the Save step carries the summary, the disclaimer and the review note, and still fits at ${width}x${height}`, async () => {
    const { ui, card, page } = await openCard(mountFull);
    try {
      await page.setViewportSize({ width, height });
      const dialog = await openWizard(page, card);
      await goTo(dialog, 'terms');
      await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
      const text = await dialog.innerText();
      assert.match(text, /Terms and conditions\s+Estimated or calculated value, not a promised value\./, 'the disclaimer is on the step');
      assert.ok(text.includes('Every kind in this value'), 'the summary is on the step');
      assert.ok(text.includes(REVIEW.reason), 'the review note is on the step');
      const fit = await page.evaluate(() => {
        const body = document.querySelector('[role=dialog] [data-wizard-body]');
        return { scroll: body.scrollHeight, client: body.clientHeight };
      });
      assert.ok(fit.scroll <= fit.client + 1, `body scrolls: ${fit.scroll} > ${fit.client}`);
    } finally { await ui.close(); }
  });
}
