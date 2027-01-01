import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const DEMO_LIST = { showcases: [{ id: 'acme', session_id: '42', title: 'Acme retail', business: 'Acme', summary: 'Demo' }] };
const RUN_VALUE = { totals: [{ currency: 'AED', amount: 12000, calculated: 9000, estimated: 3000 }], n: 3, n_calculated: 1, n_estimated: 1, n_measured: 0, n_none: 1, n_shared: 0 };
const VALUE_TOTALS = { runs: [{ session_id: '42', name: 'Acme', ...RUN_VALUE, run_value: RUN_VALUE }], all: RUN_VALUE, truncated: false, cap: 20 };
const STATS_TOGGLE = 'Totals in this go/inspire Database';
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json(DEMO_LIST));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ runs: { 42: { use_cases: {}, totals: { estimated: { AED: 3000 } } } }, totals: { estimated: { AED: 3000 } } }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(req.query.session_id ? { run: { totals: [], n: 0 }, use_cases: {} } : VALUE_TOTALS));
};
const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 1280, height: 800 }];

for (const vp of VIEWPORTS) {
  test(`REQ-1167 REQ-095 Value across runs sits above the all-runs stats and the stats collapse from the keyboard, at ${vp.width}x${vp.height}`, async () => {
    const ui = await openUi('app', REVIEW_STATE, '', { mount });
    const { page } = ui;
    try {
      await page.setViewportSize(vp);
      await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
      await page.getByRole('button', { name: 'Value across all runs', exact: true }).click();
      const overall = page.getByRole('region', { name: 'Value across runs' });
      const stats = page.getByRole('region', { name: 'Across all runs' });
      await overall.waitFor({ timeout: 20000 });
      await stats.waitFor({ timeout: 20000 });
      assert.ok((await overall.boundingBox()).y < (await stats.boundingBox()).y, 'the value banner is above the all-runs stats');
      const toggle = stats.getByRole('button', { name: STATS_TOGGLE });
      assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
      await toggle.focus();
      await page.keyboard.press('Enter');
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false', 'Enter collapses the stats');
      assert.equal(await page.locator('[data-portfolio-card="businesses"]').isVisible(), false);
      await page.keyboard.press('Space');
      assert.equal(await toggle.getAttribute('aria-expanded'), 'true', 'Space expands the stats again');
    } finally {
      await ui.close();
    }
  });

  test(`REQ-1167 REQ-096 every run card shows its value, and not calculated where the run has none, at ${vp.width}x${vp.height}`, async () => {
    const ui = await openUi('app', REVIEW_STATE, '', { mount });
    const { page } = ui;
    try {
      await page.setViewportSize(vp);
      await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
      await page.locator('[data-run="42"] [data-run-value] [data-run-value-total]').waitFor({ timeout: 20000 });
      await page.getByRole('button', { name: /Show 1 more run/ }).click();
      assert.equal((await page.locator('[data-run="41"] [data-run-value] [data-run-value-state="not-calculated"]').innerText()).trim(), 'not calculated yet');
      const lines = await page.locator('[data-run]:not([data-run="demo"])').evaluateAll((els) => els.map((el) => el.querySelectorAll('[data-run-value]').length));
      assert.ok(lines.length >= 5 && lines.every((n) => n === 1), `every run card has one value line: ${lines.join(',')}`);
    } finally {
      await ui.close();
    }
  });
}
