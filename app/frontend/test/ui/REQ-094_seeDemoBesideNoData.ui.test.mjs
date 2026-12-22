import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const DEMO_LIST = { showcases: [{ id: 'acme', session_id: '42', title: 'Acme retail', business: 'Acme', summary: 'Demo' }] };
const mountWith = (showcase) => (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json(showcase));
};

async function openEmptyStart(showcase) {
  const ui = await openUi('app', { ...REVIEW_STATE, sessions: [] }, '', { mount: mountWith(showcase) });
  await ui.page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
  await ui.page.locator('[data-runs-none]').waitFor({ timeout: 20000 });
  return ui;
}

test('REQ-094 the no-data Start shows See Demo beside the start button, and it opens the demo', async () => {
  const ui = await openEmptyStart(DEMO_LIST);
  const { page } = ui;
  try {
    const none = page.locator('[data-runs-none]');
    const see = none.getByRole('button', { name: 'See Demo', exact: true });
    const start = none.locator('[data-start-new]');
    await see.waitFor({ timeout: 20000 });
    const [a, b] = [await see.boundingBox(), await start.boundingBox()];
    assert.ok(Math.abs(a.y - b.y) < 20, `See Demo sits on the start button's row (${a.y} vs ${b.y})`);
    assert.ok(a.x > b.x, 'See Demo is beside the start button');
    await see.click();
    await page.getByRole('region', { name: 'Demo' }).waitFor({ timeout: 20000 });
    assert.equal(await page.evaluate(() => window.location.hash), '#/demo/acme/review');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('REQ-094 with no demo installed the no-data Start offers no See Demo', async () => {
  const ui = await openEmptyStart({});
  try {
    assert.equal(await ui.page.getByRole('button', { name: 'See Demo', exact: true }).count(), 0);
  } finally {
    await ui.close();
  }
});
