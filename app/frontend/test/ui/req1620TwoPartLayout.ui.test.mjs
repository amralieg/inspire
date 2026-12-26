import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const COL = (name, type, n) => ({ column_name: name, data_type: type, ordinal_position: n });
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'customers'] },
  columnsByTable: {
    'main.s.orders': [COL('order_id', 'BIGINT', 1), COL('brand', 'STRING', 2)],
    'main.s.customers': [COL('customer_id', 'BIGINT', 1), COL('brand', 'STRING', 2)],
  },
  readinessRows: [{ row_count: '1200' }],
};

const twoParts = (html) => {
  const tree = html.indexOf('data-table-tree');
  const columns = html.indexOf('data-column-search');
  return tree !== -1 && columns !== -1 && tree < columns;
};

test('REQ-1620 planted: a layout missing either part, or with the parts swapped, is caught', () => {
  assert.equal(twoParts('<div data-table-tree></div><div data-column-search></div>'), true);
  assert.equal(twoParts('<div data-column-search></div>'), false);
  assert.equal(twoParts('<div data-table-tree></div>'), false);
  assert.equal(twoParts('<div data-column-search></div><div data-table-tree></div>'), false);
});

test('REQ-1620: Data Filters shows part 1 (the tree of every picked table) above part 2 (the column list with search, row filters and Select all)', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    await page.locator('button[title="orders"]').click();
    await page.locator('button[title="customers"]').click();
    await idle(page);
    await page.getByRole('button', { name: /Advanced Settings/ }).click();
    await page.getByRole('button', { name: /Focus on part of your data/ }).click();
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    await page.getByRole('searchbox', { name: 'Search column names' }).waitFor({ timeout: 15000 });
    const section = page.locator('[data-data-filters]');
    assert.equal(twoParts(await section.evaluate((el) => el.innerHTML)), true, 'the tree comes first, the column part second');
    assert.equal(await section.locator('[data-table-tree] [data-tree-level="table"]').count(), 2, 'part 1 lists every picked table');
    assert.equal(await section.locator('[data-column-search] input[type="search"]').count(), 1, 'part 2 holds the column search');
    await page.getByRole('searchbox', { name: 'Search column names' }).fill('brand');
    await section.locator('[data-column-search]').getByText(/2 columns in 2 tables match/).waitFor({ timeout: 15000 });
  } finally {
    await ui.close();
  }
});
