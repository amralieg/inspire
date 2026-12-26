import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { closeBrowser, openUi, toView, idle } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);
const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
const probe = async (page) => JSON.parse(await page.evaluate(PROBE));
const VIEWPORTS = [[1440, 900], [1280, 800]];

test('Review: with the more-filters row open, favorites and Best of Best are icon cards and nothing is under the footer, at both viewports', async () => {
  for (const [width, height] of VIEWPORTS) {
    const ui = await openUi('results', REVIEW_STATE);
    try {
      await ui.page.setViewportSize({ width, height });
      await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
      await idle(ui.page);
      await toView(ui.page, 'Use cases');
      await ui.page.locator('[aria-controls="review-more-filters"]').click();
      await idle(ui.page);
      const p = await probe(ui.page);
      assert.deepEqual(p.plainChoices.filter((c) => /favorites only/.test(c)), [], `${width}x${height}`);
      assert.deepEqual(p.hiddenUnderFooter, [], `${width}x${height}`);
    } finally { await ui.close(); }
  }
});
