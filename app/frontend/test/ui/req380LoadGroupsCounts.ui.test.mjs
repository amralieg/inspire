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
  groupCounts: [{ brand: 'Acme', records: 1234 }, { brand: 'Globex', records: 56 }],
  groupCountsByColumn: { brand: [{ brand: 'Acme', records: 1234 }, { brand: 'Globex', records: 56 }] },
};

async function openSearch(page) {
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await page.locator('button[title="main"]').click();
  await page.locator('button[title="s"]').click();
  await page.locator('button[title="orders"]').click();
  await idle(page);
  await page.getByRole('button', { name: /Advanced Settings/ }).click();
  await page.getByRole('button', { name: /Focus on part of your data/ }).click();
  await page.getByRole('radio', { name: /Set filters by hand/ }).click();
  await page.getByRole('searchbox', { name: 'Search column names' }).waitFor({ timeout: 15000 });
  await until(async () => (await page.locator('[data-search-hint]').count()) === 1, 'the search hint shows once the columns are read', 15000);
}

test('REQ-380: Load groups on a column with values lists each group with its row count, never 0', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await openSearch(page);
    await page.getByRole('searchbox', { name: 'Search column names' }).fill('brand');
    const row = page.locator('[data-column-hit="brand"]').first();
    await row.waitFor({ timeout: 10000 });
    await row.getByRole('button', { name: 'Load groups on brand in orders' }).click();
    await page.locator('[data-row-groups="brand"] [data-group-value="Acme"]').waitFor({ timeout: 10000 });
    const list = page.getByRole('list', { name: 'Groups of brand' });
    const rows = await list.locator('li').evaluateAll((els) => els.map((el) => el.innerText.replace(/\s+/g, ' ').trim()));
    assert.deepEqual(rows, ['Acme 1,234', 'Globex 56'], 'both groups are listed with their counts');
    assert.equal(await page.locator('[data-row-groups="brand"]').getByText(/is empty in all|no rows the App can read/).count(), 0, 'no empty-list reason on a populated column');
  } finally {
    await ui.close();
  }
});
