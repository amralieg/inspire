import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};

async function openStart(state) {
  const ui = await openUi('app', state, '', { mount });
  try {
    await ui.page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    await ui.page.locator('[data-run="42"]').waitFor({ timeout: 20000 });
  } catch (err) {
    await ui.close();
    throw err;
  }
  return ui;
}

const mvp = (sid, total, started, live, building) => ({ sid, is_total: total, mvps_started: started, mvps_live: live, mvps_building: building, mvps_failed: '0',
  apps: '0', dashboards: '0', genie_spaces: '0', alerts: '0' });

test('REQ-026 a Start run card shows how many of its MVPs are live and none for a run with no live MVP', async () => {
  const state = { ...REVIEW_STATE, portfolioMvps: [mvp(null, '1', '4', '3', '2'), mvp('42', '0', '3', '3', '2'), mvp('41', '0', '1', '0', '0')] };
  const ui = await openStart(state);
  const { page } = ui;
  try {
    const live = page.locator('[data-run="42"] [data-run-live]');
    await live.waitFor({ timeout: 20000 });
    assert.equal((await live.innerText()).replace(/\s+/g, ' ').trim(), '3 live');
    assert.equal(await page.locator('[data-run="41"] [data-run-live]').count(), 0, 'a run with no live MVP shows no live count');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
