import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-378: when Databricks fails to list the tables of several picked schemas with the same reason, the column search shows that reason
// once (not one line per schema) with one Try again, and a refusal never reads as a connection error per row.
const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const REASON = 'listing failed for the pin test';

test('REQ-378: three schemas that fail to list with one reason show one error line and one Try again', async () => {
  let failing = true;
  const ui = await openUi('launch', { catalogs: ['main'], schemas: { main: ['s', 't', 'u'] }, tables: { 'main.s': ['a'], 'main.t': ['b'], 'main.u': ['c'] } }, '', {
    init: (page) => page.route((url) => /^\/api\/tables\/main\/[stu]$/.test(url.pathname), (route) => (failing
      ? route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: REASON }) })
      : route.continue())),
  });
  const { page } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await page.locator('button[title="main"]').click();
    for (const s of ['s', 't', 'u']) await page.locator(`button[title="${s}"]`).click();
    await idle(page);
    await page.getByRole('button', { name: /Advanced Settings/ }).click();
    await page.getByRole('button', { name: /Focus on part of your data/ }).click();
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    await page.locator('[data-list-errors]').waitFor({ timeout: 15000 });
    assert.equal(await page.locator('[data-list-errors]').count(), 1, 'one error block');
    assert.equal(await page.locator('[data-list-errors] [role="alert"]').count(), 1, 'one reason line, not one per schema');
    assert.doesNotMatch(await page.locator('[data-list-errors]').innerText(), /and \d+ more/, 'equal reasons are not counted as more');
    assert.equal(await page.getByRole('button', { name: 'Try again' }).count(), 1, 'one Try again');
    failing = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await until(async () => (await page.locator('[data-list-errors]').count()) === 0, 'Try again re-reads the failed listings and the error goes', 15000);
  } finally {
    await ui.close();
  }
});
