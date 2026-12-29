import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const GRANT = 'GRANT USE CATALOG ON CATALOG `main` TO `app-sp-9`';
const mountWith = (permissions, asked) => (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.post('/api/run/check', (_req, res) => { asked.push(1); res.json({ permissions, warnings: [] }); });
};

test('REQ-AUD-04: a missing grant found by the scan at load opens Permission Required before any flow starts', async () => {
  const asked = [];
  const ui = await openUi('app', {}, '#/home', { mount: mountWith([{ statements: [GRANT] }], asked) });
  try {
    const dialog = ui.page.locator('[data-permission-dialog=""]');
    await dialog.waitFor({ timeout: 20000 });
    assert.ok(asked.length >= 1, 'the run check was asked at load');
    assert.match(await dialog.innerText(), /USE CATALOG|app-sp-9|Permission Required/);
    assert.equal(await ui.page.locator('[data-start-wizard]').count(), 0);
    assert.equal(asked.length, 1);
    assert.equal(await dialog.locator('[data-wizard-page]').count(), 0);
  } finally { await ui.close(); }
});

test('REQ-AUD-04: a clean scan at load opens nothing', async () => {
  const asked = [];
  const ui = await openUi('app', {}, '#/home', { mount: mountWith([], asked) });
  try {
    await ui.page.getByRole('button', { name: 'Get Started' }).first().waitFor({ timeout: 20000 });
    await ui.page.waitForTimeout(2500);
    assert.ok(asked.length >= 1, 'the run check was asked at load');
    assert.equal(await ui.page.locator('[data-permission-dialog=""]').count(), 0);
  } finally { await ui.close(); }
});
