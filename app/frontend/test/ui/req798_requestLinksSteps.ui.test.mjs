import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const tables = ['sales_catalog.s.t0', 'sales_catalog.s.t1', 'ops_catalog.s.t0'];
const grant = (full) => { const [c, s, t] = full.split('.'); return `GRANT SELECT ON TABLE \`${c}\`.\`${s}\`.\`${t}\` TO \`app-principal\``; };
const statements = tables.map(grant);
const url = (full) => `https://workspace.example.com/explore/data/${full.split('.').join('/')}`;

const mount = (app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ spGrants: true, source: 'rest', truncated: false,
    catalogs: [{ name: 'sales_catalog', partial: { missing: statements } }],
    permissions: [{ statements, instructions: [], steps: [], principal: 'app-principal', why: 'x' }] }));
  app.get('/api/catalogs/:catalog/schemas', (_req, res) => res.json({ schemas: [] }));
  app.post('/api/access-request/check', (_req, res) => res.json({ offered: false, links: tables.map((full) => ({ type: 'TABLE', full_name: full, url: url(full) })) }));
};

test('REQ-798: the other request links open the Permissions tab and the dialog asks the person to click Request permission there', async () => {
  const ui = await openUi('launch', {}, '', { mount });
  const { page } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await page.locator('[data-catalog-partial="sales_catalog"] button').waitFor({ timeout: 20000 });
    await idle(page);
    await page.locator('[data-catalog-partial="sales_catalog"] button').click();
    const list = page.locator('[data-request-links]');
    await list.waitFor({ timeout: 20000 });
    const hrefs = await list.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    assert.ok(hrefs.length >= 1 && hrefs.every((h) => /[?&]activeTab=permissions$/.test(h)), hrefs.join(' '));
    assert.match(await list.innerText(), /click Request permission/, 'the person is told what to click on that page');
  } finally {
    await ui.close();
  }
});
