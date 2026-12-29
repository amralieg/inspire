import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const ORDERS = 'main.s.orders';
const CUSTOMERS = 'other.s.customers';
const KEY = (_sql, parameters) => {
  const t = parameters.find((p) => p.name === 't').value;
  return { rows: t === 'orders' ? [{ column_name: 'customer_id', ref_catalog: 'other', ref_schema: 's', ref_table: 'customers', ref_column: 'customer_id' }] : [] };
};
const STATE = {
  catalogs: ['main', 'other'],
  schemas: { main: ['s'], other: ['s'] },
  tables: { 'main.s': ['orders'], 'other.s': ['customers'] },
  columnsByTable: {
    [ORDERS]: [{ column_name: 'order_id', data_type: 'BIGINT', ordinal_position: 1 }, { column_name: 'customer_id', data_type: 'BIGINT', ordinal_position: 2 }],
    [CUSTOMERS]: [{ column_name: 'customer_id', data_type: 'BIGINT', ordinal_position: 1 }],
  },
  statements: { 'AS ref_table': KEY },
  primaryKeys: [],
};
const FULL = 'main.s.orders.customer_id → other.s.customers.customer_id';

test('REQ-1609: a relationship between tables of two catalogs is labelled with the full catalog.schema.table on both sides, in the picker, the suggestion and the saved list', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    await page.locator('button[title="orders"]').click();
    await page.locator('button[title="other"]').click();
    await page.locator('button[title="other.s"]').click();
    await page.locator('button[title$="customers"]').click();
    await idle(page);
    await page.getByRole('button', { name: /Advanced Settings/ }).click();
    await page.getByRole('button', { name: /Focus on part of your data/ }).click();
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    await page.locator('[data-relationships]').waitFor({ timeout: 15000 });
    await page.locator('[data-list="source"]').getByRole('button', { name: ORDERS, exact: true }).click();
    await page.locator('[data-list="target"]').getByRole('button', { name: CUSTOMERS, exact: true }).click();
    await page.getByRole('button', { name: 'Link', exact: true }).click();
    const suggested = page.locator('[data-suggested-link]');
    await suggested.first().waitFor({ timeout: 15000 });
    assert.equal(await suggested.first().getAttribute('data-suggested-link'), FULL);
    await page.getByRole('button', { name: `Add suggested link ${FULL}` }).click();
    await page.getByRole('button', { name: 'Close' }).first().click();
    assert.equal(await page.locator('[data-relationship]').first().getAttribute('data-relationship'), FULL);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
