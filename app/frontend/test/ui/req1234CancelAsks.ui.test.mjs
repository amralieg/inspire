import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

test('REQ-1234: Cancel and the header close ask before closing a wizard that holds answers, and the wizard stays when the person declines', async () => {
  const empty = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main'] };
  const ui = await openUi('choose', empty, '&demo=1', { mount: (app) => app.get('/api/me', (_req, res) => res.json({ person: { username: 'walker' } })) });
  try {
    const asked = [];
    ui.page.on('dialog', (d) => { asked.push(d.message()); d.dismiss(); });
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    assert.equal(asked.length, 2, `both closes ask first: ${asked}`);
    assert.equal(await ui.page.getByRole('dialog', { name: WIZ_TITLE }).count(), 1);
  } finally { await ui.close(); }
});
