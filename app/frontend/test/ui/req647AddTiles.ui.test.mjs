// REQ-647: "Remove all", then add domains one by one with the big + tile, choosing the tables each one holds; the + tile is bigger than a domain tile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const tbl = (from, n) => Array.from({ length: n }, (_, i) => `main.sales.t${String(from + i).padStart(2, '0')}`);
const NAMES = ['Alpha', 'Bravo', 'Charlie'];
const PROPOSAL = { domains: NAMES.map((name, i) => ({ name, tables: tbl(i * 4 + 1, 4), subdomains: [] })) };
const DRAFT = { businessName: 'Example Co', dataChoice: 'find', tables: PROPOSAL.domains.flatMap((d) => d.tables).map((name) => ({ name })) };

test('REQ-647: Remove all, then the + tile adds a domain with the tables picked, one by one', async () => {
  const ui = await openUi('wizStep', {}, '&step=domains', { mount: (app) => app.post('/api/inspire/domains/propose', (_req, res) => res.json(PROPOSAL)), init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, DRAFT) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domain="Charlie"]').waitFor({ timeout: 15000 });
    await step.locator('[data-domain-add]').waitFor({ timeout: 15000 });
    const box = async (sel) => page.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.width * r.height; });
    assert.ok(await box('[data-domain-add] button') >= (await box('[data-wiz-domains-grid] > li[data-domain]')) * 0.6, 'the + tile is a big tile');
    await step.getByRole('button', { name: 'Remove all' }).click();
    await page.waitForFunction(() => !document.querySelector('[data-wiz-domains-grid] > li[data-domain]'), null, { timeout: 5000 });
    const addOne = async (name, picks) => {
      await step.getByRole('button', { name: 'Add domain' }).click();
      await step.getByLabel('New domain name').fill(name);
      for (const t of picks) await step.getByLabel(t, { exact: true }).check();
      await step.getByRole('button', { name: 'Add', exact: true }).click();
      await step.locator(`[data-domain="${name}"]`).waitFor({ timeout: 5000 });
    };
    await addOne('Shipment', tbl(1, 3));
    assert.equal((await step.locator('[data-domain="Shipment"] [data-domain-count]').innerText()).trim(), '3 tables');
    await addOne('Invoice', tbl(4, 2));
    assert.equal((await step.locator('[data-domain="Invoice"] [data-domain-count]').innerText()).trim(), '2 tables');
    assert.equal(await step.locator('[data-wiz-domains-grid] > li[data-domain]').count(), 2);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
