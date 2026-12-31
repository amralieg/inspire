// REQ-1234 (REQ-585 R9): a lapsed sign-in makes fetchRenewing reload the page once; the open Start wizard must come back (its draft is kept), not vanish to Home.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

test('REQ-1234: the Start wizard is open again after the sign-in reload', async () => {
  let lapsed = false;
  const mount = (app) => app.get('/api/me', (_req, res) => (lapsed ? res.status(401).json({ error: 'signed out' }) : res.json({ person: { username: 'walker' } })));
  const empty = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main'] };
  const ui = await openUi('choose', empty, '&demo=1', { mount });
  try {
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    lapsed = true;
    const reloaded = ui.page.waitForEvent('load', { timeout: 15000 });
    await ui.page.evaluate(() => fetch('/api/me').then(() => {})); // plain fetch does not renew; the wizard's own read does
    await ui.page.evaluate(async () => { const { makeApiFetch } = await import('/src/lib/apiClient.js'); return makeApiFetch({})('/api/me', { raise: false }).catch(() => {}); }).catch(() => {});
    await reloaded;
    await ui.page.getByRole('dialog', { name: WIZ_TITLE }).waitFor({ timeout: 15000 });
    assert.equal(await ui.page.getByRole('dialog', { name: WIZ_TITLE }).count(), 1);
  } finally { await ui.close(); }
});
