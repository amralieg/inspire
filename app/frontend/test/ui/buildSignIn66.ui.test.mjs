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

// W66: the same recovery is in the shared read path, so the Monitor poll asks again after one 401 instead of failing at once.
test('W66: the Monitor run read is asked again after one 401, without a reload', async () => {
  const log = { run: 0, late: 0, until: Date.now() + 700 };
  const mount = (app) => {
    app.get('/api/run/777', (_req, res) => {
      log.run += 1;
      if (Date.now() < log.until) return res.status(401).json({ error: 'Your Databricks sign-in has expired.' });
      log.late += 1;
      return res.json({ run_id: 777, run_name: 'Inspire Discover', life_cycle_state: 'RUNNING' });
    });
    app.get('/api/run/777/cancel', (_req, res) => res.json({ allowed: true }));
    app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Acme Retail', completed_percent: 40, processing_status: 'running', completed_on: null } }));
    app.get('/api/inspire/steps', (_req, res) => res.json({ steps: [] }));
  };
  const ui = await openUi('monitor', {}, '', { mount });
  const { page } = ui;
  try {
    await page.evaluate(() => { window.__w66 = true; });
    await page.waitForFunction(() => true);
    const t0 = Date.now();
    log.until = t0 + 700;
    while (log.late < 1 && Date.now() - t0 < 4000) await page.waitForTimeout(100);
    assert.ok(log.late >= 1, `the 401 read was asked again and answered (reads: ${log.run}; must-fail before the fix)`);
    assert.equal(await page.evaluate(() => window.__w66 === true), true, 'the page was not reloaded');
  } finally {
    await ui.close();
  }
});
