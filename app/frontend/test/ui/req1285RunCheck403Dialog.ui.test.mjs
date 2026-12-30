// REQ-1285 (ISS-C85-02, High): a non-admin's wizard run check answered 403 with grants locked Next and never opened Permission Required.
// Must-keep: the 403 payload's grants open the dialog (the grant text shows) and Next stays blocked until the grant is made.
// Must-fail guard: the same 403 with no grants opens no dialog, so a dialog that appears for every 403 (or never) is caught by one of the two cases.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const NAMES = ['alpha', 'beta'];
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const GRANT = { statements: ['GRANT USE SCHEMA ON SCHEMA `c`.`s` TO `person`', 'GRANT SELECT ON SCHEMA `c`.`s` TO `person`'], principal: 'person', why: 'Discover reads c.s.t1 with your own access, and you cannot read it yet.' };
const mountWith = (withGrants) => (app) => {
  app.get('/api/inspire/value/totals', (_req, res) => res.json({ runs: [], all: { totals: [], n: 0 }, truncated: false, cap: 20 }));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: NAMES.map((name) => ({ name, schemas: 1, tables: 3 })) }));
  app.post('/api/run/check', (_req, res) => res.status(403).json({ error: 'You cannot read 2 tables', unreadable: ['c.s.t1', 'c.s.t2'], ...(withGrants ? { permissions: [GRANT] } : {}) }));
};

// drive the real wizard to the Data step and pick a catalog, which asks the run check
async function pickCatalog(ui) {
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
  return { dialog, next };
}

test('REQ-1285 must-keep: a 403 run check with grants opens Permission Required and keeps Next blocked', async () => {
  const ui = await openUi('choose', { ...EMPTY, catalogs: NAMES }, '&demo=1', { mount: mountWith(true) });
  try {
    const { dialog, next } = await pickCatalog(ui);
    const perm = ui.page.locator('[data-permission-dialog=""]');
    await perm.waitFor({ timeout: 15000 });
    assert.match(await perm.innerText(), /GRANT SELECT ON SCHEMA `c`\.`s`/, 'the dialog lists the grant the 403 names');
    await dialog.locator('[data-data-access-note]').waitFor({ timeout: 15000 });
    assert.equal(await next.isDisabled(), true, 'Next stays blocked until the grant is made');
  } finally { await ui.close(); }
});

test('REQ-1285 must-fail guard: a 403 run check with no grants opens no dialog (the access note and a blocked Next only)', async () => {
  const ui = await openUi('choose', { ...EMPTY, catalogs: NAMES }, '&demo=1', { mount: mountWith(false) });
  try {
    const { dialog, next } = await pickCatalog(ui);
    await dialog.locator('[data-data-access-note]').waitFor({ timeout: 15000 });
    assert.equal(await ui.page.locator('[data-permission-dialog=""]').count(), 0, 'no grants, so no Permission Required dialog');
    assert.equal(await next.isDisabled(), true);
  } finally { await ui.close(); }
});
