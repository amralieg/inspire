import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const UNREADABLE = ['main.s.a', 'main.s.b'];
const HOST = 'https://example.cloud.databricks.com';
const mount = (app) => {
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [], all: null, truncated: false, cap: 20 }));
  app.get('/api/inspire/scope/counts', (req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 3 }] }));
  app.post('/api/run/check', (req, res) => res.json({ error: 'You can no longer read some tables.', unreadable_all: UNREADABLE }));
  app.post('/api/access-request', (req, res) => res.json({ results: req.body.objects.map((o) => ({ type: o.type, full_name: o.full_name, for: 'person', sent: false, destinations: [], reason: 'No destination is set.', url: `${HOST}/explore/data/${o.full_name.split('.').join('/')}` })) }));
};
const init = (page) => page.addInitScript(() => { window.__opened = []; window.open = (url) => { window.__opened.push(url); return null; }; });

test('REQ-798: when Databricks refuses the requests, every refused table opens its own Permissions page on the permissions tab and the steps say to click Request permission', async () => {
  const ui = await openUi('choose', { ...EMPTY, catalogs: ['main'] }, '&demo=1', { mount, init });
  try {
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    const next = dialog.getByRole('button', { name: 'Next', exact: true });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    await next.click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next.click();
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.waitFor();
    await data.locator('[data-wiz-kind="choose"]').click();
    await data.getByRole('checkbox', { name: 'main', exact: true }).check({ timeout: 15000 });
    const note = dialog.locator('[data-data-access-note]');
    await note.waitFor({ timeout: 15000 });
    await note.getByRole('button', { name: 'Request Access' }).click();
    await note.getByRole('button', { name: 'Open the Permissions page', exact: true }).click();
    await note.getByRole('button', { name: 'Open the Permissions page of main.s.b' }).click();
    const opened = await ui.page.evaluate(() => window.__opened);
    assert.deepEqual(opened, [`${HOST}/explore/data/main/s/a?activeTab=permissions`, `${HOST}/explore/data/main/s/b?activeTab=permissions`]);
    assert.match(await note.locator('[data-request-steps]').innerText(), /click Request permission/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
