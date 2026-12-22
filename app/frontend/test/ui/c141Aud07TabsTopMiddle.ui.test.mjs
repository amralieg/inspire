import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

for (const [width, height] of [[1440, 900], [1280, 800]]) {
  test(`REQ-AUD-07: at ${width}x${height} the run header tabs sit at the top middle of the page, right of the run name`, async () => {
    const ui = await openUi('results', REVIEW_STATE, '', { init: (page) => page.setViewportSize({ width, height }) });
    const { page } = ui;
    try {
      const tabs = page.locator('[data-run-box] nav[aria-label="Results sections"] [role="tab"]');
      await tabs.first().waitFor();
      const boxes = await tabs.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((r) => ({ left: r.left, right: r.right })));
      const centre = (Math.min(...boxes.map((b) => b.left)) + Math.max(...boxes.map((b) => b.right))) / 2;
      const vw = await page.evaluate(() => document.documentElement.clientWidth);
      assert.ok(Math.abs(centre - vw / 2) <= 40, `tabs centre ${centre} vs page ${vw / 2}`);
      const name = await page.locator('[data-run-box]').getByRole('heading', { level: 2 }).boundingBox();
      assert.ok(Math.min(...boxes.map((b) => b.left)) > name.x + name.width - 1, 'tabs stay right of the run name');
      assert.deepEqual(ui.pageErrors, []);
    } finally { await ui.close(); }
  });
}
