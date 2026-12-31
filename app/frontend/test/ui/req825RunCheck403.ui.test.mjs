// REQ-825 REQ-826: a run check answered 403 with the tables the App cannot read still shows the Data step's access note.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const NAMES = ['alpha', 'beta'];
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const mount = (app) => {
  app.get('/api/inspire/value/totals', (_req, res) => res.json({ runs: [], all: { totals: [], n: 0 }, truncated: false, cap: 20 }));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: NAMES.map((name) => ({ name, schemas: 1, tables: 3 })) }));
  app.post('/api/run/check', (_req, res) => res.status(403).json({ error: 'You cannot read 2 tables', unreadable: ['c.s.t1', 'c.s.t2'], ...(app.locals.grants ? { permissions: [GRANT] } : {}) }));
};
const GRANT = { statements: ['GRANT USE SCHEMA ON SCHEMA `c`.`s` TO `person`', 'GRANT SELECT ON SCHEMA `c`.`s` TO `person`'], principal: 'person', why: 'Discover reads c.s.t1 with your own access, and you cannot read it yet.' };
const mountGrants = (app) => { app.locals.grants = true; mount(app); };

// the run check lives in StartWizard, so the test drives the real wizard to the Data step (as req803RunCheckInflight does)
test('REQ-825 REQ-826: a 403 run check shows the access note naming the unreadable tables and blocks Next', async () => {
  const ui = await openUi('choose', { ...EMPTY, catalogs: NAMES }, '&demo=1', { mount });
  try {
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    const next = dialog.getByRole('button', { name: 'Next', exact: true });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    await next.click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next.click();
    const step = dialog.locator('[data-wiz-step="data"]');
    await step.waitFor();
    await step.locator('[data-wiz-kind="choose"]').click();
    await step.getByRole('checkbox', { name: 'alpha', exact: true }).check({ timeout: 15000 });
    const note = dialog.locator('[data-data-access-note]');
    await note.waitFor({ timeout: 15000 });
    const text = await note.innerText();
    assert.match(text, /c\.s\.t1/);
    assert.match(text, /c\.s\.t2/);
    assert.match(text, /Request Access first, or choose other tables/);
    assert.equal(await next.isDisabled(), true, 'Next is blocked while tables cannot be read');
  } finally { await ui.close(); }
});

// ISS-C85-02 REQ-406: a 403 run check that carries grants opens the Permission Required dialog (it stayed a locked Next before)
test('ISS-C85-02 REQ-406: a 403 run check with grants opens the Permission Required dialog', async () => {
  const ui = await openUi('choose', { ...EMPTY, catalogs: NAMES }, '&demo=1', { mount: mountGrants });
  try {
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    const next = dialog.getByRole('button', { name: 'Next', exact: true });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    await next.click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next.click();
    const step = dialog.locator('[data-wiz-step="data"]');
    await step.waitFor();
    await step.locator('[data-wiz-kind="choose"]').click();
    await step.getByRole('checkbox', { name: 'alpha', exact: true }).check({ timeout: 15000 });
    await ui.page.locator('[data-permission-dialog=""]').waitFor({ timeout: 15000 });
    assert.match(await ui.page.locator('[data-permission-dialog=""]').innerText(), /GRANT SELECT ON SCHEMA `c`\.`s`/, 'the dialog lists the grant the payload names');
    assert.equal(await next.isDisabled(), true, 'Next stays blocked until the grant is made');
  } finally { await ui.close(); }
});
