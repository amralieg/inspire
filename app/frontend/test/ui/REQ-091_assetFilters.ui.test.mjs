import test from 'node:test';
import assert from 'node:assert/strict';
import { built } from './implementFixtures.js';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};
const BLANK = {
  app: { app_name: '', app_url: '' },
  dashboard: { dashboard_id: '', dashboard_url: '' },
  genie_space: { genie_space_id: '', genie_space_url: '' },
  alert: { alert_id: '', alert_url: '' },
};
const STATUS = (omit) => JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(built().asset_status)).filter(([k]) => k !== omit)));

for (const [filter, missingOn, shown, hidden] of [
  ['app', 'N01-U02', 'Predict churn', 'Score upsell'],
  ['dashboard', 'N01-U02', 'Predict churn', 'Score upsell'],
  ['genie_space', 'N01-U02', 'Predict churn', 'Score upsell'],
  ['alert', 'N01-U01', 'Score upsell', 'Predict churn'],
]) {
  test(`REQ-091: ticking ${filter} lists only builds holding that asset, unticking restores both`, async () => {
    const history = [built({ use_case_id: 'N01-U01', ...(missingOn === 'N01-U01' ? { ...BLANK[filter], asset_status: STATUS(filter) } : {}) }),
      built({ use_case_id: 'N01-U02', ...(missingOn === 'N01-U02' ? { ...BLANK[filter], asset_status: STATUS(filter) } : {}) })];
    const ui = await openUi('app', { ...REVIEW_STATE, history }, '', { mount });
    const { page } = ui;
    try {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.waitForLoadState('networkidle');
      await page.waitForFunction(() => !document.body.innerText.includes('Connecting to workspace'), null, { timeout: 20000 });
      await page.evaluate(() => { window.localStorage.clear(); window.location.hash = '#/build/42/N01-U01'; });
      const rail = page.locator('nav[aria-label="Use cases"]');
      await rail.waitFor({ timeout: 20000 });
      const box = page.locator(`[data-asset-filter="${filter}"]`);
      await box.waitFor({ timeout: 20000 });
      const text = () => rail.innerText();
      await page.waitForFunction(() => { const t = document.querySelector('nav[aria-label="Use cases"]')?.innerText || ''; return t.includes('Score upsell') && t.includes('Predict churn'); }, null, { timeout: 20000 });
      await box.check();
      await page.waitForFunction((h) => !document.querySelector('nav[aria-label="Use cases"]')?.innerText.includes(h), hidden, { timeout: 10000 });
      const ticked = await text();
      assert.ok(ticked.includes(shown), `${filter} ticked keeps ${shown}`);
      assert.ok(!ticked.includes(hidden), `${filter} ticked hides ${hidden}`);
      await box.uncheck();
      await page.waitForFunction((h) => document.querySelector('nav[aria-label="Use cases"]')?.innerText.includes(h), hidden, { timeout: 10000 });
      assert.deepEqual(ui.pageErrors, []);
    } finally { await ui.close(); }
  });
}
