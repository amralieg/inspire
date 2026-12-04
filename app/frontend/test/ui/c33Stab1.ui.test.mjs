// c33_stab1 (RC7W-W1a-03, RC7W-W1b-07): Escape on a wizard with changes asks first; the draft survives Cancel and a reopen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const mount = (app) => app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [], all: null, truncated: false, cap: 20 }));

test('RC7W-W1b-07: Escape asks before closing a wizard with changes; staying keeps it open, leaving then reopening resumes the pick', async () => {
  const ui = await openUi('choose', EMPTY, '&demo=1', { mount });
  try {
    const { page } = ui;
    const asked = [];
    page.on('dialog', (d) => { asked.push(d.message()); d.dismiss(); });
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    await dialog.getByRole('button', { name: 'Next' }).click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await dialog.getByRole('button', { name: 'Next' }).waitFor();
    await page.waitForFunction(() => document.querySelector('[data-wiz-path="discover"]:is([aria-checked="true"],[aria-pressed="true"],[data-selected="true"])') || [...document.querySelectorAll('[role="dialog"] button')].some((b) => b.textContent.trim() === 'Next' && !b.disabled));
    await page.keyboard.press('Escape');
    for (let i = 0; i < 100 && !asked.length; i += 1) await page.waitForTimeout(100);
    assert.equal(asked.length, 1, 'Escape asked before closing');
    assert.equal(await dialog.count(), 1, 'dismissing the question keeps the wizard open');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await dialog.waitFor({ state: 'detached' });
    await page.locator('[data-start-new]').first().click();
    await page.getByRole('dialog', { name: WIZ_TITLE }).waitFor();
    assert.equal(await page.locator('[data-wiz-path="discover"][aria-checked="true"], [data-wiz-path="discover"][aria-pressed="true"], [data-wiz-path="discover"][data-selected="true"]').count() > 0
      || await page.getByRole('dialog', { name: WIZ_TITLE }).getByRole('button', { name: 'Next' }).isEnabled(), true, 'the reopened wizard keeps the pick');
  } finally { await ui.close(); }
});

test('RC7W-W1a-03: a pick made before /api/me answers is still kept when the wizard is closed and reopened', async () => {
  let release;
  const slow = new Promise((r) => { release = r; });
  const slowMe = (app) => { mount(app); app.get('/api/me', async (_req, res) => { await slow; res.json({ person: { username: 'owner@example.com' } }); }); };
  const ui = await openUi('choose', EMPTY, '&demo=1', { mount: slowMe });
  try {
    const { page } = ui;
    page.on('dialog', (d) => d.dismiss());
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    await dialog.getByRole('button', { name: 'Next' }).click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await dialog.getByRole('button', { name: 'Next' }).waitFor();
    release();
    await page.waitForTimeout(500);
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await dialog.waitFor({ state: 'detached' });
    await page.locator('[data-start-new]').first().click();
    await page.getByRole('dialog', { name: WIZ_TITLE }).waitFor();
    await page.locator('[data-wiz-start-over]').waitFor({ timeout: 5000 });
  } finally { await ui.close(); }
});
