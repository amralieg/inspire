// REQ-595a (Amr: "Allow customer sort by value"): at desktop width the header row sorts, so no extra "Sort by" select is shown.
// Phone case removed (Amr: remove phone work).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openReview } from './req512Support.mjs';

test.after(closeBrowser);

test('C47-CUJ-C-F12 T-595a: at 1440 px desktop has no extra Sort by control and keeps the headers only', async () => {
  const { ui, page } = await openReview({ width: 1440, height: 900 });
  try {
    assert.equal(await page.getByLabel('Sort by').isVisible(), false, 'desktop keeps the headers only');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
