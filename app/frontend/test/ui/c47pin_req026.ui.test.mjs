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

test('REQ-026 a Start run card shows its MVPs building with a spinner and a Go to Build button that opens Build on that run', async () => {
  const state = { ...REVIEW_STATE, portfolioMvps: [mvp(null, '1', '4', '1', '2'), mvp('42', '0', '3', '1', '2'), mvp('41', '0', '1', '0', '0')] };
  const ui = await openStart(state);
  const { page } = ui;
  try {
    const building = page.locator('[data-run="42"] [data-run-building]');
    await building.waitFor({ timeout: 20000 });
    assert.equal(await building.locator('[data-run-building-spinner]').count(), 1, 'a run with MVPs building shows a spinner');
    assert.match((await building.innerText()).replace(/\s+/g, ' ').trim(), /^2 building Go to Build$/, 'the running count and the button');
    assert.equal(await page.locator('[data-run="41"] [data-run-building]').count(), 0, 'a run with nothing building shows no spinner or button');
    await building.getByRole('button', { name: 'Go to Build' }).click();
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor({ timeout: 20000 });
    assert.equal(await page.locator('[data-build-filter]').getAttribute('data-build-filter'), 'mvps_started');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
