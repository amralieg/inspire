// REQ-456 (FX-36): when the App still cannot read billing, the Review list says so ONCE with the exact GRANT and Copy; no card repeats it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const GRANT = 'GRANT SELECT ON TABLE `system`.`billing`.`usage` TO `app-sp-id`';
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/implement/usecase-assets', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/implement/usecase-dbus', (_req, res) => res.json({ state: 'denied', use_cases: {}, message: 'DBUs need the App to read system.billing.usage.',
    permissions: [{ statements: [GRANT], principal: 'app-sp-id', exact: true }] }));
};

test('a denied billing read shows one notice with the GRANT and Copy, and no card line says the App cannot read billing', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount });
  const { page } = ui;
  try {
    const list = page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-assets]').first().waitFor({ timeout: 15000 });
    await page.locator('[data-billing-notice]').waitFor({ timeout: 15000 });
    assert.ok(await list.locator('[data-use-case-assets]').count() >= 5, 'at least 5 cards');
    assert.equal(await page.locator('[data-billing-notice]').count(), 1, 'exactly one notice');
    const notice = await page.locator('[data-billing-notice]').textContent();
    assert.ok(notice.includes(GRANT), 'the notice names the exact GRANT');
    assert.equal(await page.locator('[data-billing-notice]').getByRole('button', { name: 'Copy', exact: true }).count(), 1);
    assert.equal(await list.getByText(/cannot read billing/).count(), 0, 'no card says it');
    assert.equal(await list.locator('[data-asset="dbus"]').count(), 0, 'the card DBU line is hidden');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
