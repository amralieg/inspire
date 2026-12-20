// C47 pin REQ-091: Build page side panel filters for Apps, Dashboards, Genie, Alerts; ticking one filters the list; unticking restores it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { built } from './implementFixtures.js';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { ASSET_FILTERS, assetFilterCounts, filterByAssets } from '../../src/lib/implementControl.js';

const latest = (extra) => ({ ...built(extra), asset_status: JSON.parse(built().asset_status) });
const none = { app_url: '', app_name: '', dashboard_id: '', dashboard_url: '', genie_space_id: '', genie_space_url: '', alert_id: '', alert_url: '' };
const only = (...on) => ({ ...none, ...Object.fromEntries(Object.keys(none).filter((k) => on.some((o) => k.startsWith(o))).map((k) => [k, built()[k]])) });
const item = (id, extra) => ({ id, latest: latest(extra) });
const groups = [{ key: 'g', items: [item('A', only('app')), item('D', only('dashboard')), item('G', only('genie')), item('L', only('alert')), item('AD', only('app', 'dashboard'))] }];
const ids = (gs) => gs.flatMap((g) => g.items.map((i) => i.id));

test('REQ-091: the side panel offers Apps, Dashboards, Genie and Alerts filters', () => {
  const have = ASSET_FILTERS.map(([id]) => id);
  for (const id of ['app', 'dashboard', 'genie_space', 'alert']) assert.ok(have.includes(id), `filter ${id}`);
  const counts = Object.fromEntries(assetFilterCounts(groups[0].items).map((c) => [c.id, c.count]));
  assert.deepEqual([counts.app, counts.dashboard, counts.genie_space, counts.alert], [2, 2, 1, 1], 'each filter counts the builds that hold the asset');
});

test('REQ-091: ticking one filters the list to builds with that asset, ticking two unions them, none restores the full list', () => {
  assert.deepEqual(ids(filterByAssets(groups, ['app'])), ['A', 'AD']);
  assert.deepEqual(ids(filterByAssets(groups, ['alert'])), ['L']);
  assert.deepEqual(ids(filterByAssets(groups, ['genie_space'])), ['G']);
  assert.deepEqual(ids(filterByAssets(groups, ['dashboard', 'alert'])), ['D', 'L', 'AD']);
  assert.deepEqual(ids(filterByAssets(groups, [])), ['A', 'D', 'G', 'L', 'AD'], 'unticking restores the list');
});

test('REQ-091: the Build page renders a checkbox per filter and applies the ticked ones to the list', () => {
  const page = fs.readFileSync(new URL('../../src/pages/ImplementPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /type="checkbox" data-asset-filter=\{entry\.id\}/);
  assert.match(page, /filterByAssets\(/);
});

// Render test (REQ-091): the real Build page in a browser; ticking Apps lists only the build with an App, unticking restores both.
test.after(closeBrowser);
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mountBase = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};
const NO_APP = { app_name: null, app_url: null };

for (const [w, h] of [[1440, 900], [1280, 800]]) {
  test(`REQ-091: Build page at ${w}x${h}: ticking Apps lists only the build with an App, unticking restores the list`, async () => {
    const history = [built({ use_case_id: 'N01-U01' }), built({ use_case_id: 'N01-U02', ...NO_APP, asset_status: JSON.stringify({ alert: { state: 'ready' } }) })];
    const ui = await openUi('app', { ...REVIEW_STATE, history }, '', { mount: mountBase });
    const { page } = ui;
    try {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForLoadState('networkidle');
      await page.waitForFunction(() => !document.body.innerText.includes('Connecting to workspace'), null, { timeout: 20000 });
      await page.evaluate(() => { window.localStorage.clear(); window.location.hash = '#/build/42/N01-U01'; });
      const rail = page.locator('nav[aria-label="Use cases"]');
      await rail.waitFor({ timeout: 20000 });
      const box = page.locator('[data-asset-filter="app"]');
      await box.waitFor({ timeout: 20000 });
      const listed = async (name) => (await rail.getByText(name, { exact: false }).count()) > 0;
      await page.waitForFunction(() => document.querySelector('nav[aria-label="Use cases"]')?.innerText.includes('Score upsell'), null, { timeout: 20000 });
      assert.ok((await listed('Predict churn')) && (await listed('Score upsell')), 'before ticking both builds are listed');
      await box.check();
      await page.waitForFunction(() => !document.querySelector('nav[aria-label="Use cases"]')?.innerText.includes('Score upsell'), null, { timeout: 10000 });
      assert.ok(await listed('Predict churn'), 'ticked Apps keeps the build with an App');
      assert.ok(!(await listed('Score upsell')), 'ticked Apps hides the build without an App');
      await box.uncheck();
      await page.waitForFunction(() => document.querySelector('nav[aria-label="Use cases"]')?.innerText.includes('Score upsell'), null, { timeout: 10000 });
      assert.deepEqual(ui.pageErrors, []);
    } finally {
      await ui.close();
    }
  });
}
