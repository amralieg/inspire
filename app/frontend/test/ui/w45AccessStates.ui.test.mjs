// REQ-825/REQ-826 (W45): the Data grid shows what the person AND the App can read: green both, red person cannot (Request Access),
// amber only Inspire cannot (Let Inspire read); and nothing moves past the Data step while a picked table cannot be read.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const CATALOGS = [{ name: 'both', readable: true, inspire_readable: true }, { name: 'appless', readable: true, inspire_readable: false }, { name: 'locked', readable: false, inspire_readable: false }];

test('REQ-825: rows are green (both read), amber with Let Inspire read (App cannot), red with Request Access (person cannot)', async () => {
  const mount = (app) => app.get('/api/catalogs', (_req, res) => res.json({ catalogs: CATALOGS, truncated: false }));
  const ui = await openUi('wizStep', {}, '&step=find', { mount, init: (page) => page.addInitScript(() => { window.__WIZ_DRAFT__ = { catalogs: [] }; }) });
  try {
    const step = ui.page.locator('[data-wiz-step="find"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /^Show \d+ catalogs? you cannot read$/ }).click();
    const state = (n) => step.locator(`tr[data-grid-row="${n}"]`).getAttribute('data-grid-state');
    assert.deepEqual([await state('both'), await state('appless'), await state('locked')], ['ok', 'app', 'person']);
    await step.locator('tr[data-grid-row="appless"]').getByText('go/inspire cannot read this yet').waitFor();
    await step.locator('tr[data-grid-row="appless"]').getByRole('button', { name: 'Let go/inspire read' }).waitFor();
    await step.locator('tr[data-grid-row="locked"]').getByRole('button', { name: 'Request Access' }).waitFor();
  } finally { await ui.close(); }
});

test('REQ-826: a picked table the person cannot read names itself with Request Access and blocks Next', async () => {
  const mount = (app) => {
    app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 3 }] }));
    app.post('/api/run/check', (_req, res) => res.json({ error: 'You can no longer read some tables.', unreadable_all: ['main.s.secret'] }));
  };
  const empty = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main'] };
  const ui = await openUi('choose', empty, '&demo=1', { mount });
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
    await data.locator('[data-wiz-kind="choose"]').click();
    await data.getByRole('checkbox', { name: 'main', exact: true }).check({ timeout: 15000 });
    const note = dialog.locator('[data-data-access-note]');
    await note.waitFor({ timeout: 15000 });
    assert.match(await note.innerText(), /main\.s\.secret/);
    assert.match(await note.innerText(), /choose other tables/);
    assert.equal(await next.isDisabled(), true);
  } finally { await ui.close(); }
});
