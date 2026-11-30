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

for (const [width, height] of [[1440, 900], [1280, 800]]) {
  test(`L${width}: the live-size Save step does not scroll at ${width}x${height}, with the tick and Accept and save in view`, async () => {
    const { ui, card, page } = await openCard(mountLive);
    try {
      await page.setViewportSize({ width, height });
      const dialog = await openWizard(page, card);
      await goTo(dialog, 'terms');
      await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
      const fit = await page.evaluate(() => {
        const dlg = document.querySelector('[role=dialog]');
        const body = dlg.querySelector('[data-wizard-body]');
        const inView = (el) => { const r = el?.getBoundingClientRect(); return Boolean(r && r.top >= 0 && r.bottom <= window.innerHeight); };
        const tick = [...dlg.querySelectorAll('input[type=checkbox]')].find((c) => /accept these terms/.test(c.closest('label')?.textContent || ''));
        const save = [...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Accept and save');
        return { scroll: body.scrollHeight, client: body.clientHeight, tick: inView(tick), save: inView(save) };
      });
      console.log(`save-step body ${width}x${height}: scrollHeight ${fit.scroll} clientHeight ${fit.client}`);
      assert.ok(fit.scroll <= fit.client + 1, `body scrolls: ${fit.scroll} > ${fit.client}`);
      assert.equal(fit.tick, true, 'tick in view');
      assert.equal(fit.save, true, 'Accept and save in view');
    } finally { await ui.close(); }
  });
}
