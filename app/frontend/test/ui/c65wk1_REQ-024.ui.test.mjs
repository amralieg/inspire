// REQ-024: a use case card shows "value at stake" and "value saved" as two highlighted figures, readable and inside the card at both desktop sizes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';
import { openReader } from './reviewRows.mjs';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const VALUE = { use_cases: { 'N01-U01': { at_stake: [{ kind: 'money', unit: 'AED', amount: 2400 }], saved: [{ kind: 'money', unit: 'AED', amount: 900 }], measured: true } }, run: { at_stake: [], saved: [], mvps_measured: 1 } };

for (const [width, height] of [[1440, 900], [1280, 800]]) {
  test(`REQ-024: at stake and saved are two bold, distinct, in-card figures at ${width}x${height}`, async () => {
    const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount: (app) => {
      app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
      app.get('/api/showcase', (_req, res) => res.json({}));
      app.get('/api/inspire/value', (_req, res) => res.json(VALUE));
    } });
    const { page } = ui;
    try {
      await page.setViewportSize({ width, height });
      const list = page.getByRole('region', { name: 'Use case list' });
      await list.locator('[data-use-case-row]').first().waitFor();
      const reader = await openReader(page, list.locator('[data-use-case-row]').filter({ hasText: 'Predict churn' }));
      const badge = reader.locator('[data-value-badge]');
      await badge.waitFor({ timeout: 15000 });
      const look = (side) => badge.locator(`[data-value-headline="${side}"]`).evaluate((el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); const body = getComputedStyle(document.body);
        return { weight: Number(s.fontWeight), size: parseFloat(s.fontSize), color: s.color, bodyColor: body.color, w: r.width, h: r.height, x: r.x, right: r.right }; });
      const [stake, saved] = [await look('at stake'), await look('saved')];
      for (const [name, f] of [['at stake', stake], ['saved', saved]]) {
        assert.ok(f.weight >= 600, `${name} is bold (weight ${f.weight})`);
        assert.ok(f.size >= 18, `${name} is large (${f.size}px)`);
        assert.ok(f.w > 0 && f.h > 0 && f.right <= width, `${name} is on screen and inside the window`);
      }
      for (const side of ['at stake', 'saved']) {
        const text = (await badge.locator(`[data-value-headline="${side}"]`).innerText()).trim();
        assert.match(text, /\d/, `${side} shows the published figure, not a placeholder ("${text}")`);
        assert.doesNotMatch(text, /none/i, `${side} is not empty`);
      }
      assert.equal(await reader.locator('[data-value-state="not-measured"]').count(), 0, 'a measured use case never reads Not measured yet');
      assert.notEqual(stake.x, saved.x, 'the two figures sit apart, not on top of each other');
      const card = await badge.boundingBox();
      assert.ok(card.width > 120 && card.x + card.width <= width, 'the badge fits the window');
      assert.deepEqual(ui.pageErrors, []);
    } finally {
      await ui.close();
    }
  });
}
