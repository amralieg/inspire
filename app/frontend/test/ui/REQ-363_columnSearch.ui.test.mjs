import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-363 (Amr): typing "brand" lists only the columns whose name contains brand, each with its table; a filter is added from that list;
// a column name found in several tables offers Apply to all, which filters every one of them at once.
const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const ORDERS = 'main.s.orders';
const CUSTOMERS = 'main.s.customers';
const COL = (name, type, n) => ({ column_name: name, data_type: type, ordinal_position: n });
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'customers'] },
  columnsByTable: {
    [ORDERS]: [COL('order_id', 'BIGINT', 1), COL('brand', 'STRING', 2), COL('amount', 'DECIMAL(12,2)', 3)],
    [CUSTOMERS]: [COL('customer_id', 'BIGINT', 1), COL('brand', 'STRING', 2), COL('sub_brand_code', 'STRING', 3), COL('name', 'STRING', 4)],
  },
  readinessRows: [{ row_count: '1200' }],
};

async function openSearch(page) {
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
  await until(async () => (await page.locator('[data-search-hint]').count()) === 1, 'the columns are read', 15000);
}

test('REQ-363: typing brand lists only columns with brand in the name, each with its table, and Apply to all filters every table that has the name', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await openSearch(page);
    await page.getByRole('searchbox', { name: 'Search column names' }).fill('brand');
    await page.locator('[data-column-hit="brand"]').first().waitFor({ timeout: 10000 });
    const hits = await page.locator('[data-column-hit]').evaluateAll((els) => els.map((el) => el.getAttribute('data-column-hit')));
    assert.deepEqual(hits.sort(), ['brand', 'brand', 'sub_brand_code'], 'only columns containing brand, one row per table');
    const text = await page.locator('[data-column-hit]').first().locator('xpath=ancestor::*[self::section or self::div][1]').innerText();
    assert.doesNotMatch(text, /amount|order_id|customer_id/, 'columns without brand are not listed');
    assert.equal(await page.locator('[data-column-hit="sub_brand_code"]').getByRole('button', { name: /Apply to all/ }).count(), 0, 'a name in one table has no Apply to all');
    const group = page.locator('[data-column-hit="brand"]').first();
    await group.getByRole('button', { name: /Apply to all/ }).click();
    await page.getByLabel('Value for brand in 2 tables').fill('Acme');
    await page.getByRole('button', { name: 'Add value' }).click();
    await page.getByRole('button', { name: 'Apply to all tables' }).click();
    const inUse = page.locator('[data-filters-in-use]');
    await inUse.locator(`[data-filter-table="${ORDERS}"][data-scope-condition="brand"]`).waitFor({ timeout: 5000 });
    await inUse.locator(`[data-filter-table="${CUSTOMERS}"][data-scope-condition="brand"]`).waitFor({ timeout: 5000 });
    assert.equal(await inUse.locator('[data-scope-condition="sub_brand_code"]').count(), 0, 'Apply to all touches only the exact column name');
  } finally {
    await ui.close();
  }
});

test('REQ-363 (must-exclude): text that matches no column lists none and offers no filter', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await openSearch(page);
    await page.getByRole('searchbox', { name: 'Search column names' }).fill('zzz');
    await idle(page);
    assert.equal(await page.locator('[data-column-hit]').count(), 0);
  } finally {
    await ui.close();
  }
});
