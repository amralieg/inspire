import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const col = (name) => ({ column_name: name, data_type: 'BIGINT', ordinal_position: 1 });
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'customers', 'items'] },
  columnsByTable: { 'main.s.orders': [col('id')], 'main.s.customers': [col('id')], 'main.s.items': [col('id')] },
  primaryKeys: [],
};

test('REQ-371: each side holds exactly one picked table, a second pick replaces the first', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    for (const t of ['orders', 'customers', 'items']) await page.locator(`button[title="${t}"]`).click();
    await idle(page);
    await page.getByRole('button', { name: /Advanced Settings/ }).click();
    await page.getByRole('button', { name: /Focus on part of your data/ }).click();
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    await page.locator('[data-relationships]').waitFor({ timeout: 15000 });
    const pressed = (side) => page.locator(`[data-list="${side}"] button[aria-pressed="true"]`);
    const source = page.locator('[data-list="source"]');
    const target = page.locator('[data-list="target"]');
    assert.equal(await pressed('source').count(), 0);
    await source.getByRole('button', { name: 'orders', exact: true }).click();
    await source.getByRole('button', { name: 'items', exact: true }).click();
    assert.equal(await pressed('source').count(), 1, 'a second source pick replaces the first');
    assert.equal(await pressed('source').getAttribute('title'), 'main.s.items');
    await target.getByRole('button', { name: 'customers', exact: true }).click();
    await target.getByRole('button', { name: 'orders', exact: true }).click();
    assert.equal(await pressed('target').count(), 1, 'a second target pick replaces the first');
    assert.equal(await pressed('target').getAttribute('title'), 'main.s.orders');
    await page.getByRole('button', { name: 'Link', exact: true }).first().click();
    const dialog = page.locator('[data-link-dialog]');
    await dialog.getByRole('list', { name: 'Columns of items' }).waitFor({ timeout: 15000 });
    await dialog.getByRole('list', { name: 'Columns of orders' }).waitFor();
    assert.equal(await dialog.getByRole('list', { name: 'Columns of customers' }).count(), 0, 'the dialog holds only the one pair of tables');
  } finally {
    await ui.close();
  }
});
