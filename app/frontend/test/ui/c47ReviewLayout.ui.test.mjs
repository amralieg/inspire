// C47-B51 REQ-512c/512d: Review rows (name larger, value box never over the reviewed text, boxes at the right) and no separate Build next on Review;
// the run box carries the run name and the run total value. Bounding boxes at 1440, 1280 and 390.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openReview } from './req512Support.mjs';

test.after(closeBrowser);

const overlap = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;

// The first page load compiles the app (cold vite); a slow first load is not the behaviour under test.
test('warm up the app', async () => {
  try { (await openReview()).ui.close(); } catch { /* cold start timeout */ }
});

for (const width of [1440, 1280, 390]) {
  test(`REQ-512c/512d at ${width}px: bigger name, no overlap, boxes at the right, no Build next on Review`, async () => {
    const { ui, page, list } = await openReview({ width, height: 900 });
    try {
      const rows = list.locator('[data-use-case-row]');
      const n = Math.min(await rows.count(), 6);
      assert.ok(n > 0, 'rows are listed');
      for (let i = 0; i < n; i++) {
        const row = rows.nth(i);
        const rb = await row.boundingBox();
        const name = await row.locator('[data-row-name]').boundingBox();
        const value = await row.locator('[data-value-box]').first().boundingBox();
        const score = await row.locator('[data-score-box]').first().boundingBox();
        const font = await row.locator('[data-row-name]').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
        assert.ok(font >= 18, `row ${i}: the name is larger than body text (${font}px)`);
        const texts = await row.locator('[data-row-name], [data-row-statement], [data-row-domain]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
        for (const t of texts) assert.ok(!overlap(t, value), `row ${i}: the value box does not cover the reviewed text`);
        for (const t of texts) assert.ok(!overlap(t, score), `row ${i}: the score box does not cover the reviewed text`);
        assert.ok(!overlap(value, score), `row ${i}: the score and value boxes do not overlap`);
        assert.ok(value.x >= rb.x && value.x + value.width <= rb.x + rb.width + 1, `row ${i}: the value box stays inside the row`);
        if (width >= 768) assert.ok(value.x > name.x + name.width - 1 && value.x + value.width > rb.x + rb.width * 0.7, `row ${i}: the boxes sit to the right of the name`);
        else assert.ok(value.y >= name.y + name.height - 1, `row ${i}: on a phone the value box sits under the name`);
      }
      if (width < 768) assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll on a phone');
      assert.equal(await page.locator('[data-build-next]').count(), 0, 'Review has no Build next section');
      assert.equal(await page.getByText('Build next', { exact: true }).count(), 0, 'no Build next heading on Review');
      const box = page.locator('[data-run-box]');
      assert.ok((await box.locator('h2').innerText()).trim().length > 0, 'the run box shows the run name');
      assert.equal(await box.locator('[data-run-total-value]').count(), 1, 'the run box shows the run total value');
      assert.deepEqual(ui.pageErrors, []);
    } finally { await ui.close(); }
  });
}
