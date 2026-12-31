// REQ-605: Score and Value boxes sit centred under the SCORE and VALUE headers at 1440 and 1280. Row-named proof (T-605-01 stays in results.ui.test.mjs):
// must-keep = the real page, measured; must-fail = the header grid drifts from the row grid (planted CSS) and the same measurement catches it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { RESULTS } from './implementFixtures.js';

test.after(closeBrowser);

const cards = (page) => page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]');
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

// Largest horizontal gap between a column header centre and the centre of its box in the first 3 rows.
async function worstOffset(page) {
  let worst = 0, seen = 0;
  for (const [key, sel] of [['score', '[data-score-box]'], ['value', '[data-value-box]']]) {
    const hb = await page.locator(`[data-use-case-head] [data-sort-head="${key}"]`).boundingBox();
    for (let i = 0; i < 3; i += 1) {
      const box = cards(page).nth(i).locator(sel).first();
      if (!(await box.count())) continue;
      const b = await box.boundingBox();
      worst = Math.max(worst, Math.abs(b.x + b.width / 2 - (hb.x + hb.width / 2)));
      seen += 1;
    }
  }
  assert.ok(seen > 0, 'at least one Score or Value box measured');
  return worst;
}

test('REQ-605: Score and Value boxes are centred under their headers at 1440 and 1280, and a header grid that drifts from the row grid is caught', async () => {
  const ui = await openUi('results', { results: RESULTS, useCases: [] });
  const { page } = ui;
  try {
    await cards(page).first().waitFor();
    for (const width of [1440, 1280]) {
      await page.setViewportSize({ width, height: 1000 });
      await settle(page);
      const kept = await worstOffset(page);
      assert.ok(kept <= 8, `${width}px must-keep: worst offset ${kept}`);
    }
    await page.addStyleTag({ content: '[data-use-case-head]{grid-template-columns:22px 30px 22px minmax(0,1fr) 66px 66px 120px 200px 28px !important}' });
    await settle(page);
    const drifted = await worstOffset(page);
    assert.ok(drifted > 8, `must-fail: planted header drift gives offset ${drifted}, expected > 8`);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
