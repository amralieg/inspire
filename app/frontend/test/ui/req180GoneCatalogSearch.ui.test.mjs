import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const COL = (name, type, n) => ({ column_name: name, data_type: type, ordinal_position: n });
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders'] },
  columnsByTable: { 'main.s.orders': [COL('order_id', 'BIGINT', 1), COL('brand', 'STRING', 2)] },
  readinessRows: [{ row_count: '1200' }],
};
const GONE = 'The catalog gone does not exist or go/inspire cannot see it, so gone.sales.orders cannot be searched. Swap it in Edit > Data step for the table you mean.';
const mount = (app) => app.post('/api/data-management/columns', (_req, res) => res.json({
  hits: [{ table: 'main.s.orders', column: 'brand', type: 'STRING' }], total: 1, shown: 1, limit: 200, missing: [GONE] }));

test('REQ-180: a gone catalog in the column search names the picked table, never information_schema, with no Try again', async () => {
  const ui = await openUi('launch', STATE, '', { mount });
  const { page } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    await page.locator('button[title="orders"]').click();
    await idle(page);
    await page.getByRole('button', { name: /Advanced Settings/ }).click();
    await page.getByRole('button', { name: /Focus on part of your data/ }).click();
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    await page.getByRole('searchbox', { name: 'Search column names' }).fill('brand');
    const missing = page.locator('[data-search-missing]');
    await until(async () => (await missing.count()) === 1, 'the gone catalog line shows under the hits', 15000);
    const line = (await missing.innerText()).replace(/\s+/g, ' ');
    assert.match(line, /gone\.sales\.orders/);
    assert.doesNotMatch(line, /information_schema/);
    assert.equal(await missing.getByRole('button', { name: 'Try again' }).count(), 0, 'a gone catalog is permanent, Try again cannot change it');
    const note = missing.locator('[role="status"]');
    assert.equal(await note.count(), 1, 'the gone-catalog note is a status, not an alert');
    assert.equal(await missing.locator('[role="alert"], .text-error-fg').count(), 0, 'the note is not in the error colour');
    assert.notEqual(await note.evaluate((el) => getComputedStyle(el).color), await page.evaluate(() => { const probe = document.createElement('span'); probe.className = 'text-error-fg'; document.body.appendChild(probe); const c = getComputedStyle(probe).color; probe.remove(); return c; }), 'the note colour differs from the error colour');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
