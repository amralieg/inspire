// scratch
// REQ-496b (FX-106), REQ-507: every step of the 8-step value wizard fits the dialog body (no scroll) at 1440x900 and 1280x800 with the largest live content:
// all 5 drivers on with long names and 5 inputs each (data and estimate), 3 market factors, the review note, History with 2 versions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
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


const dump = (page) => page.evaluate(() => {
  const dlg = document.querySelector('[role=dialog]');
  const h = (el) => Math.round(el.getBoundingClientRect().height);
  const body = dlg.querySelector('[data-wizard-body]');
  const pg = dlg.querySelector('[data-wizard-page]');
  const out = [`dlg ${h(dlg)} body ${h(body)}/${body.scrollHeight} footer ${h(dlg.querySelector('[data-wizard-footer]').parentElement)}`];
  let el = body; while (el && el !== dlg) { out.push(`up ${el.tagName} ${h(el)} ${String(el.className).slice(0, 50)}`); el = el.parentElement; }
  const name = pg.getAttribute('data-wizard-page');
  const walk = (e, d) => { for (const c of e.children) { out.push(`${'  '.repeat(d)}${c.tagName} ${h(c)} ${c.getAttributeNames().filter((a) => a.startsWith('data-')).join(',')} ${String(c.className).slice(0, 40)}`); if (d < 3 && /chart|ormula|space-y|grid/.test(String(c.className) + c.getAttributeNames().join())) walk(c, d + 1); } };
  out.push('PAGE ' + name + ' ' + h(pg)); walk(pg, 1);
  return out.join('\n');
});
test('scratch dump 1280', async () => {
  const { ui, card, page } = await openCard(mountLive);
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await card.getByRole('button', { name: 'Edit value' }).click();
    const dialog = page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
    await dialog.waitFor();
    for (let i = 0; i < 24; i += 1) {
      await dialog.locator('[data-wizard-page]').first().waitFor();
      const at = await dialog.locator('[data-wizard-page]').first().getAttribute('data-wizard-page');
      if (!at.startsWith('scope:') && at !== 'filter' && at !== 'data') await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
      if (['data', 'driver:risk_avoided', 'terms'].includes(at)) console.log('DUMP ' + at + '\n' + await dump(page));
      if (at === 'terms') break;
      await next(dialog);
    }
  } finally { await ui.close(); }
});
