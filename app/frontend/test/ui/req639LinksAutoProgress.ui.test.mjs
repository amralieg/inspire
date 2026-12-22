import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const side = (table, column) => ({ table: `main.s.${table}`, column });
const SUGGESTED = [
  { from: side('orders', 'customer_id'), to: side('customers', 'customer_id'), source: 'declared key' },
  { from: side('line', 'order_id'), to: side('orders', 'order_id'), source: 'matching column name' },
];
const TABLES = ['main.s.orders', 'main.s.customers', 'main.s.line'];

test('REQ-639: the Links step reads by itself on mount, shows progress while pending, then lists the links and the summary', async () => {
  let release;
  const gate = new Promise((r) => { release = r; });
  const asked = [];
  const mount = (app) => app.post('/api/relationships', async (req, res) => {
    asked.push(req.body);
    await gate;
    res.json({ suggestions: SUGGESTED, labels: {}, metric_views: [] });
  });
  const ui = await openUi('wizStep', {}, '&step=links', { mount, init: async (p) => {
    await p.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { tables: TABLES });
    await p.addInitScript(() => {
    window.__BLANK__ = 0;
    const look = () => {
      const sec = document.querySelector('[data-wiz-joins]');
      if (sec && !sec.querySelector('[data-wiz-joins-loading],[data-wiz-links-summary],[data-wiz-link],[role="alert"],[data-wiz-joins-none]')) window.__BLANK__++;
    };
    new MutationObserver(look).observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
  });
  } });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="links"]');
    await until(async () => asked.length > 0, 'the read fires on mount without a click', 15000);
    await step.locator('[data-wiz-joins-loading]').waitFor({ timeout: 15000 });
    const pending = await step.innerText();
    assert.doesNotMatch(pending, /Nothing|No links found|No joins suggested/);
    assert.equal(await step.locator('[data-wiz-link]').count(), 0);
    assert.equal(await step.locator('[data-wiz-links-summary]').count(), 0);
    assert.equal(await page.evaluate(() => window.__BLANK__), 0, 'the step never shows an empty body before the read is pending');
    release();
    await until(async () => (await step.locator('[data-wiz-link]').count()) === 2, 'two links listed', 15000);
    assert.equal(await step.locator('[data-wiz-joins-loading]').count(), 0);
    assert.match(await step.locator('[data-wiz-links-summary]').innerText(), /Found 2 links in 3 tables/);
  } finally { release(); await ui.close(); }
});
