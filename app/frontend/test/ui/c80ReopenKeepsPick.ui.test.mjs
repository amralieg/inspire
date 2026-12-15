// C80-DEVCI-RED (RC7W-W1b-07 follow-up): a wizard reopened after Cancel brings its pick back at once; it does not wait for /api/me to answer a second time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };

test('C80-DEVCI-RED: the reopened wizard shows the kept pick while /api/me is still unanswered', async () => {
  let asks = 0;
  let hold;
  const never = new Promise((r) => { hold = r; });
  const mount = (app) => {
    app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [], all: null, truncated: false, cap: 20 }));
    app.get('/api/me', async (_req, res) => { asks += 1; if (asks > 1) await never; res.json({ person: { username: 'owner@example.com' } }); });
  };
  const ui = await openUi('choose', EMPTY, '&demo=1', { mount });
  try {
    const { page } = ui;
    page.on('dialog', (d) => d.dismiss());
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    await dialog.getByRole('button', { name: 'Next' }).click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await dialog.getByRole('button', { name: 'Next' }).waitFor();
    await page.waitForTimeout(500);
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await dialog.waitFor({ state: 'detached' });
    await page.locator('[data-start-new]').first().click();
    await page.getByRole('dialog', { name: WIZ_TITLE }).waitFor();
    await page.locator('[data-wiz-start-over]').waitFor({ timeout: 3000 });
    assert.ok(asks >= 2, 'the reopen asked /api/me again, and the pick came back without waiting for it');
    hold();
  } finally { await ui.close(); }
});
