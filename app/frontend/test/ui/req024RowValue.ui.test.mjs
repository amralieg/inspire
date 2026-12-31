import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const VALUE = { use_cases: { 'N01-U01': { at_stake: [{ kind: 'money', unit: 'AED', amount: 2400 }], saved: [{ kind: 'money', unit: 'AED', amount: 900 }], measured: true } }, run: { at_stake: [], saved: [], mvps_measured: 1 } };

for (const [width, height] of [[1440, 900], [1280, 800]]) {
  test(`REQ-024: each use case card in the list shows its value at stake and saved, highlighted, at ${width}x${height}`, async () => {
    const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount: (app) => {
      app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
      app.get('/api/showcase', (_req, res) => res.json({}));
      app.get('/api/inspire/value', (_req, res) => res.json(VALUE));
    } });
    const { page } = ui;
    try {
      await page.setViewportSize({ width, height });
      const list = page.getByRole('region', { name: 'Use case list' });
      const row = list.locator('[data-use-case-row]').filter({ hasText: 'Predict churn' }).first();
      await row.waitFor();
      const line = row.locator('[data-row-value]');
      await line.waitFor({ timeout: 15000 });
      const look = (side) => line.locator(`[data-value-headline="${side}"]`).evaluate((el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); const base = getComputedStyle(el.closest('[data-use-case-row]'));
        return { text: el.textContent, weight: Number(s.fontWeight), color: s.color, base: base.color, w: r.width, right: r.right }; });
      const [stake, saved] = [await look('at stake'), await look('saved')];
      assert.match(stake.text, /2\.4K|2,400/);
      assert.match(saved.text, /900/);
      for (const [name, f] of [['at stake', stake], ['saved', saved]]) {
        assert.ok(f.weight >= 600, `${name} is bold (weight ${f.weight})`);
        assert.notEqual(f.color, f.base, `${name} is highlighted in its own colour`);
        assert.ok(f.w > 0 && f.right <= width, `${name} is on screen`);
      }
      assert.notEqual(stake.color, saved.color, 'at stake and saved are told apart');
      const other = list.locator('[data-use-case-row]').filter({ hasNotText: 'Predict churn' }).first();
      assert.equal(await other.locator('[data-row-value]').count(), 0, 'a use case with no measured value shows no figures');
      assert.deepEqual(ui.pageErrors, []);
    } finally {
      await ui.close();
    }
  });
}
