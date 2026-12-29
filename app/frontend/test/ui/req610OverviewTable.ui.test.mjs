// REQ-610: the Overview lists every use case in a table (ID, domain, use case, score, value), each column sortable, with an Excel download of the rows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, toView, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { SCORED, mountReview } from './req512Support.mjs';

test.after(closeBrowser);

const open = async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: SCORED }, '', { mount: mountReview });
  await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
  await toView(ui.page, 'Overview');
  return ui;
};
const column = (page, i) => page.locator('[data-overview-row]').evaluateAll((rows, n) => rows.map((r) => r.children[n].textContent.trim()), i);

test('REQ-610: the Overview table has the five columns, sorts by clicking a header, and downloads an .xlsx', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    await page.locator('[data-overview-panel="table"]').click();
    const table = page.locator('[data-overview-table]');
    await table.waitFor({ timeout: 10000 });
    assert.deepEqual(await table.locator('th').allTextContents(), ['ID', 'Domain', 'Use case', 'Score', 'Value']);
    const rows = await page.locator('[data-overview-row]').count();
    assert.ok(rows >= 2, 'every use case is a row');
    await table.locator('[data-sort="name"]').click();
    const asc = await column(page, 2);
    assert.deepEqual(asc, [...asc].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })));
    await table.locator('[data-sort="name"]').click();
    assert.deepEqual(await column(page, 2), [...asc].reverse());
    assert.equal(await table.locator('th[aria-sort="descending"]').count(), 1);
    await table.locator('[data-sort="score"]').click();
    const scores = (await column(page, 3)).filter((s) => s !== '-').map(Number);
    assert.deepEqual(scores, [...scores].sort((a, b) => b - a), 'score opens high to low');
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.locator('[data-overview-excel]').click()]);
    assert.match(download.suggestedFilename(), /\.xlsx$/);
  } finally {
    await ui.close();
  }
});

test('REQ-610 must-keep: the Story panel and the Documents panel still render', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    assert.equal(await page.locator('[data-overview-table]').count(), 0, 'the table is its own panel');
    assert.equal(await page.locator('[data-overview-panel="story"]').getAttribute('aria-current'), 'page');
    await page.locator('[data-overview-panel="documents"]').click();
    assert.equal(await page.locator('[data-overview-panel="documents"]').getAttribute('aria-current'), 'page');
  } finally {
    await ui.close();
  }
});
