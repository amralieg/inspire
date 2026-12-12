// REQ-658 (Amr, 2 Dec): the rest of the filters sit under "Advanced", not "More filters".
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

test('Use cases: the filter fold is labelled Advanced', async () => {
  const ui = await openUi('results', REVIEW_STATE);
  try {
    await ui.page.setViewportSize({ width: 1440, height: 900 });
    await ui.page.locator('[data-use-case-no="N01-U01"]').waitFor({ timeout: 20000 });
    assert.equal(await ui.page.getByRole('button', { name: /^Advanced/ }).count(), 1, 'one Advanced button');
    assert.equal(await ui.page.getByRole('button', { name: /^More filters/ }).count(), 0, 'no More filters button');
  } finally {
    await ui.close();
  }
});

// REQ-658 (Amr: "boxes above use cases of Inspire Score, Priority etc are useless, just add primary filters, rest goes into advanced"):
// geometry and visibility on the real Review page, not text presence.
const ADVANCED = ['Technique', 'Kind', 'Quality', 'Databricks AI instruction', 'MVP', 'Value'];

test('REQ-658: above the use cases only the primary filters show, no Sort/score boxes, and the six others sit behind Advanced', async () => {
  const ui = await openUi('results', REVIEW_STATE);
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('[data-use-case-no="N01-U01"]').waitFor({ timeout: 20000 });
    const firstRowTop = (await page.locator('[data-use-case-row]').first().boundingBox()).y;
    // 1. no Sort / Inspire Score / Priority boxes above the list: no Sort group, no radio tiles, no stat-box named for a sort.
    assert.equal(await page.getByRole('radiogroup', { name: 'Sort' }).count(), 0, 'no Sort tiles');
    const boxes = await page.evaluate((top) => [...document.querySelectorAll('[role="radio"], [data-sort-tile], [data-sort]')]
      .filter((e) => e.offsetParent && e.getBoundingClientRect().bottom <= top).map((e) => e.textContent.trim().slice(0, 30)), firstRowTop);
    assert.deepEqual(boxes, [], 'no sort tiles above the first use case');
    // 2. the primary filters show inline, above the rows.
    const stats = await page.locator('[data-stat]').evaluateAll((els, top) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().bottom <= top).length, firstRowTop);
    assert.ok(stats >= 1, 'the primary filter pills show above the rows');
    // 3. none of the six advanced filters shows until Advanced is opened; then all six do, inside the panel.
    const visible = (name) => page.getByRole('combobox', { name, exact: true }).evaluateAll((els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height > 0).length);
    for (const n of ADVANCED) assert.equal(await visible(n), 0, `${n} is hidden behind Advanced`);
    const adv = page.getByRole('button', { name: /^Advanced/ });
    await adv.click();
    for (const n of ADVANCED) assert.equal(await visible(n), 1, `${n} shows once Advanced is open`);
    const panel = await page.locator('#review-more-filters').boundingBox().catch(() => null);
    if (panel) assert.ok(panel.y + panel.height <= (await page.locator('[data-use-case-row]').first().boundingBox()).y + 1, 'the advanced panel sits above the rows, not over them');
    await adv.click();
    for (const n of ADVANCED) assert.equal(await visible(n), 0, `${n} hides again when Advanced closes`);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
