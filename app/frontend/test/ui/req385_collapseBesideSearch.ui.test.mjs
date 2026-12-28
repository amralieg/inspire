import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const COL = (name, type, n) => ({ column_name: name, data_type: type, ordinal_position: n });
const ORDERS = 'main.s.orders';
const CUSTOMERS = 'main.s.customers';
const SEGMENT = 'main.s.segment_rollup';
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'customers', 'segment_rollup'] },
  columnsByTable: {
    [ORDERS]: [COL('order_id', 'BIGINT', 1), COL('brand', 'STRING', 2), COL('amount', 'DECIMAL(12,2)', 3)],
    [CUSTOMERS]: [COL('customer_id', 'BIGINT', 1), COL('brand', 'STRING', 2), COL('segment', 'STRING', 3)],
    [SEGMENT]: [COL('segment', 'STRING', 1), COL('segment_id', 'BIGINT', 2), COL('customer_segment', 'STRING', 3)],
  },
  readinessRows: [{ row_count: '1200' }],
};

// Opens Data Management with the three tables picked, so the search reads all of them.
async function openSearch(page) {
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await page.locator('button[title="main"]').click();
  await page.locator('button[title="s"]').click();
  await page.locator('button[title="orders"]').click();
  await page.locator('button[title="customers"]').click();
  await page.locator('button[title="segment_rollup"]').click();
  await idle(page);
  await page.getByRole('button', { name: /Advanced Settings/ }).click();
  await page.getByRole('button', { name: /Focus on part of your data/ }).click(); await page.getByRole('radio', { name: /Set filters by hand/ }).click(); // REQ-612 G2: by hand shows the column search
  await page.getByRole('searchbox', { name: 'Search column names' }).waitFor({ timeout: 15000 });
  await until(async () => (await page.locator('[data-search-hint]').count()) === 1, 'the search hint shows once the columns are read', 15000);
}


test('REQ-385: the Collapse names checkbox sits in the same row as the search box, right after it', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await openSearch(page);
    const box = await page.getByRole('searchbox', { name: 'Search column names' }).boundingBox();
    const tick = await page.getByRole('checkbox', { name: 'Collapse names' }).boundingBox();
    assert.ok(tick.x >= box.x + box.width - 1, 'the checkbox is to the right of the search box');
    assert.ok(Math.abs((tick.y + tick.height / 2) - (box.y + box.height / 2)) < box.height, 'on the same line as the search box');
    assert.ok(tick.x - (box.x + box.width) < 200, 'beside it, not elsewhere on the page');
  } finally {
    await ui.close();
  }
});
