// REQ-496b (FX-106), REQ-507: every step of the 8-step value wizard fits the dialog body (no scroll) at 1440x900 and 1280x800 with the largest live content:
// all 5 drivers on with long names and 5 inputs each (data and estimate), 3 market factors, the review note, History with 2 versions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, until } from './uiSupport.mjs';
import { PLAN, fakeYearly, mountWizard, next, openCard, saveFrom } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const est = (id, label, kind, def) => ({ id, label, kind, source: 'estimate', default: def, why: 'A common first estimate based on how similar teams plan this work.' });
const dat = (id, label, kind, metric) => ({ id, label, kind, source: 'data', metric });
const driver = (id, label, verb) => ({ id, label, verb, on: true, why: 'Because every case that the use case stops is a cost the business does not pay again.', asks: [
  dat(`${id}_n`, 'Cases handled every year across all stores', 'count', 'records'), dat(`${id}_m`, 'Money at risk in one case on average', 'money', 'amt'),
  est(`${id}_a`, 'Planned production volume of bakery items for each store every year', 'count', 12000), est(`${id}_b`, 'Average cost of one case of waste today', 'money', 450),
  est(`${id}_c`, 'Share of over-baked volume the use case stops', 'pct', 35)] });
const REVIEW = { approved: true, model: 'databricks-claude-opus-4-5', reason: 'The drivers are plausible for a bakery volume plan and every input is an estimate the owner can change before saving the value.' };
const factor = (id, label) => ({ id, label, why: 'Outside signals can lift or lower the revenue this use case wins over the next twelve months.', likely_pct: 3, min_pct: -10, max_pct: 10 });
const LIVE_PLAN = { ...PLAN, review: REVIEW, economic_factors: [factor('economic_trend', 'Economic trend'), factor('seasonality', 'Seasonal demand'), factor('competition', 'Competitor pricing moves')], drivers: [
  driver('risk_avoided', 'Losses avoided across every store and channel', 'AVOID RISK'), driver('time_saved', 'Analyst time saved on every review case', 'REDUCE COST'),
  driver('revenue_uplift', 'Customers kept after the first renewal', 'GROW REVENUE'), driver('cost_cut', 'Fees avoided on each outbound shipment', 'REDUCE COST'),
  driver('productivity', 'Team capacity freed for other planning work', 'REDUCE COST')] };
const yearlyOf = (amount) => ({ verb: 'REDUCE COST', period: 'Per Year', estimated: true, entries: [{ kind: 'money', unit: 'USD', amount }], total: { unit: 'USD', amount } });
const HISTORY = [
  { version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', note: '', answers: {}, yearly: yearlyOf(777000) },
  { version: 1, saved_at: '2026-11-19T10:00:00Z', saved_by: 'sam@example.com', note: '', answers: {}, yearly: yearlyOf(300000) },
];
const SAVED = { version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', yearly: yearlyOf(777000), answers: { currency: 'USD', attribution_pct: 100, drivers: {} } };
const mountLive = (app) => {
  // T-VAL-13-a (RC11D-C1-02): the live server's yearly carries the 3-year projection, so the Value story step shows its three charts; 33 px scrolled at 1280.
  const projection = { years: [{ year: 1, low: 87900, likely: 87900, high: 87900 }, { year: 2, low: 175800, likely: 175800, high: 175800 }, { year: 3, low: 219800, likely: 219800, high: 219800 }], payback_months: null, gross_only: true };
  app.post('/api/inspire/value/preview', (req, res) => res.json({ yearly: { ...fakeYearly(req.body), confidence: 'Medium', projection } }));
  mountWizard({ planReply: { plan: LIVE_PLAN }, saved: SAVED, history: HISTORY })(app);
};

const measure = (page) => page.evaluate(() => {
  const dlg = document.querySelector('[role=dialog]');
  const body = dlg.querySelector('[data-wizard-body]');
  const inView = (el) => { const r = el?.getBoundingClientRect(); return Boolean(r && r.top >= 0 && r.bottom <= window.innerHeight); };
  const tick = [...dlg.querySelectorAll('input[type=checkbox]')].find((c) => /accept these terms/.test(c.closest('label')?.textContent || ''));
  const approve = [...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Accept and save');
  const pg = dlg.querySelector('[data-wizard-page]')?.getAttribute('data-wizard-page');
  return { pg, scroll: body.scrollHeight, client: body.clientHeight, tick: inView(tick), approve: inView(approve), hasTick: Boolean(tick) };
});

for (const [width, height] of [[1440, 900], [1280, 800]]) {
  test(`W${width}: every wizard step fits ${width}x${height} with all 5 drivers on and the largest content`, async () => {
    const { ui, card, page } = await openCard(mountLive);
    try {
      await page.setViewportSize({ width, height });
      await card.getByRole('button', { name: 'Edit value' }).click();
      await page.getByRole('button', { name: 'Recalculate' }).click(); // REQ-771
      const dialog = page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
      await dialog.waitFor();
      const seen = [];
      const storyOpen = [];
      for (let i = 0; i < 24; i += 1) {
        await dialog.locator('[data-wizard-page]').first().waitFor();
        const at = await dialog.locator('[data-wizard-page]').first().getAttribute('data-wizard-page');
        if (!at.startsWith('scope:') && at !== 'filter' && at !== 'data') await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
        // The step is measured only once its own page attribute is on screen (a step in the middle of swapping has none yet, or still the last one).
        let got = null;
        await until(async () => { got = await measure(page).catch(() => null); return got?.pg === at; }, `step ${at} drawn before it is measured`, 15000);
        seen.push(got);
        if (at === 'story:draft') {
          const folds = dialog.locator('[data-story-fold]');
          for (let f = 0; f < await folds.count(); f += 1) {
            const fold = folds.nth(f);
            await fold.locator('summary').click();
            await until(async () => fold.evaluate((d) => d.open), 'fold opened', 15000);
            const fit = await page.evaluate((idx) => {
              const dlg = document.querySelector('[role=dialog]');
              const body = dlg.querySelector('[data-wizard-body]').getBoundingClientRect();
              const d = dlg.querySelectorAll('[data-story-fold]')[idx];
              const sum = d.querySelector('summary').getBoundingClientRect();
              const ctl = d.querySelector('input, button, [role=radio]')?.getBoundingClientRect() || sum;
              return { id: d.getAttribute('data-story-fold'), top: sum.top >= body.top, bottom: ctl.bottom <= body.bottom, wide: dlg.scrollWidth <= dlg.clientWidth };
            }, f);
            storyOpen.push(fit);
            await fold.locator('summary').click();
          }
        }
        if (at === 'terms') break;
        await next(dialog);
        // The next step is measured only once the dialog has left this one, so a click still being handled is never measured as a step of its own.
        await until(async () => (await dialog.locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => at)) !== at, `the dialog left step ${at}`, 15000);
      }
      await saveFrom(dialog); // T-VAL-04: the dialog closes on save, so the saved page is not a step
      for (const s of seen) console.log(`step ${s.pg} ${width}x${height}: scrollHeight ${s.scroll} clientHeight ${s.client}${s.pg === 'terms' ? ` tick ${s.tick} approve ${s.approve}` : ''}`);
      const pages = seen.map((s) => s.pg);
      assert.deepEqual(pages.filter((p) => !p.startsWith('driver:')), ['data', 'kinds', 'factors', 'adjustments', 'story:draft', 'terms'], `every step reached: ${pages}`);
      assert.equal(pages.filter((p) => p.startsWith('driver:')).length, 5, `5 driver pages: ${pages}`);
      assert.equal(pages[pages.length - 1], 'terms');
      assert.equal(storyOpen.length, 5, 'every story fold opened alone');
      assert.deepEqual(storyOpen.filter((o) => !o.top || !o.bottom || !o.wide), [], 'a fold opened alone keeps its summary and first control in view without sideways scroll');
      const bad = seen.filter((s) => s.scroll > s.client + 1).map((s) => `${s.pg}: ${s.scroll} > ${s.client}`);
      assert.deepEqual(bad, [], `steps that scroll at ${width}x${height}`);
      const approval = seen.find((s) => s.pg === 'terms');
      assert.equal(approval.tick, true, 'tick in view');
      assert.equal(approval.approve, true, 'Accept and save in view');
    } finally { await ui.close(); }
  });
}
