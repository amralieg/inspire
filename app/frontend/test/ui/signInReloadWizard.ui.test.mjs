import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

test('REQ-1234: the Start wizard is open again after the sign-in reload', async () => {
  const empty = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main'] };
  const ui = await openUi('choose', empty, '&demo=1');
  try {
    await ui.page.locator('[data-start-new]').first().click();
    await ui.page.getByRole('dialog', { name: WIZ_TITLE }).waitFor({ timeout: 15000 });
    await ui.page.reload();
    await ui.page.getByRole('dialog', { name: WIZ_TITLE }).waitFor({ timeout: 15000 });
    assert.equal(await ui.page.getByRole('dialog', { name: WIZ_TITLE }).count(), 1);
  } finally { await ui.close(); }
});
