import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

for (const rootPx of [14, 16, 18, 20]) {
  test(`at 390 px with a ${rootPx}px root font the 3 results tabs sit on one row and no label truncates`, async () => {
    const ui = await openUi('results', REVIEW_STATE, '', { init: (page) => page.setViewportSize({ width: 390, height: 800 }) });
    const { page } = ui;
    try {
      await page.getByRole('navigation', { name: 'Results sections' }).waitFor();
      await page.addStyleTag({ content: `html{font-size:${rootPx}px !important}` });
      const rows = await page.locator('[data-results-nav-item]').evaluateAll((els) => els.map((el) => {
        const label = el.querySelector('span');
        return { y: Math.round(el.getBoundingClientRect().y), cut: label.scrollWidth > label.clientWidth };
      }));
      assert.equal(rows.length, 3);
      assert.ok(rows.every((r) => Math.abs(r.y - rows[0].y) < 2), `one row: ${JSON.stringify(rows)}`);
      assert.ok(rows.every((r) => !r.cut), `no label truncates: ${JSON.stringify(rows)}`);
    } finally {
      await ui.close();
    }
  });
}
