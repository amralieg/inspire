import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { built, STUDIO_STATE } from './implementFixtures.js';

test.after(closeBrowser);

// W66 (REQ-E2E-01): a Build page left open for hours meets one 401 when its sign-in lapses; it recovers without the person reloading.
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };

test('W66: one 401 after several polls does not stop the Build page polling or show the sign-in banner', async () => {
  const log = { history: 0 };
  const mount = (app) => {
    app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
    app.get('/api/showcase', (_req, res) => res.json({}));
    app.get('/api/inspire/implement/history', (_req, res) => {
      log.history += 1;
      if (log.history === 3) return res.status(401).json({ error: 'Your Databricks sign-in has expired.' });
      return res.json({ history: [built()] });
    });
  };
  const ui = await openUi('implement', { ...STUDIO_STATE, history: [built()] }, '', { mount, init: (page) => page.clock.install() });
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    for (let i = 0; i < 6; i += 1) { await page.clock.fastForward(10000); await page.waitForTimeout(300); }
    await page.waitForTimeout(1500);
    const seen = log.history;
    assert.ok(seen >= 4, `the 401 was met (polls: ${seen})`);
    for (let i = 0; i < 3; i += 1) { await page.clock.fastForward(10000); await page.waitForTimeout(300); }
    assert.ok(log.history > seen, 'polling continues after the 401 (must-fail before the fix)');
    assert.equal(await page.locator('[data-signed-out]').count(), 0, 'no sign-in banner after a recovered 401');
  } finally {
    await ui.close();
  }
});
