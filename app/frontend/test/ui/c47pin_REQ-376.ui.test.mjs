// REQ-376 (pin): many links across tables can be made without resetting; in the column dialog one click on Link adds the pair at once (no Add link, no Done).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const ORDERS = 'main.s.orders';
const CUSTOMERS = 'main.s.customers';
const DECLARED = 'orders.customer_id → customers.customer_id';
const KEY = (_sql, parameters) => {
  const t = parameters.find((p) => p.name === 't').value;
  return { rows: t === 'orders' ? [{ column_name: 'customer_id', ref_catalog: 'main', ref_schema: 's', ref_table: 'customers', ref_column: 'customer_id' }] : [] };
};
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'customers'] },
  columnsByTable: {
    [ORDERS]: [{ column_name: 'order_id', data_type: 'BIGINT', ordinal_position: 1 }, { column_name: 'customer_id', data_type: 'BIGINT', ordinal_position: 2 },
      { column_name: 'amount', data_type: 'DECIMAL', ordinal_position: 3 }],
    [CUSTOMERS]: [{ column_name: 'customer_id', data_type: 'BIGINT', ordinal_position: 1 }, { column_name: 'name', data_type: 'STRING', ordinal_position: 2 }],
  },
  statements: { 'AS ref_table': KEY },
  primaryKeys: [],
};
async function openRelationships(page, extra = []) {
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await page.locator('button[title="main"]').click();
  await page.locator('button[title="s"]').click();
  await page.locator('button[title="orders"]').click();
  await page.locator('button[title="customers"]').click();
  for (const table of extra) await page.locator(`button[title="${table}"]`).click();
  await idle(page);
  await page.getByRole('button', { name: /Advanced Settings/ }).click();
  await page.getByRole('button', { name: /Focus on part of your data/ }).click(); await page.getByRole('radio', { name: /Set filters by hand/ }).click(); // REQ-612 G2: by hand shows the column search
  await page.locator('[data-relationships]').waitFor({ timeout: 15000 });
}

const source = (page, name) => page.locator('[data-list="source"]').getByRole('button', { name, exact: true });
const target = (page, name) => page.locator('[data-list="target"]').getByRole('button', { name, exact: true });

test('REQ-376: several links across tables are made with one click on Link each, no Add link or Done step, and the picks stay', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await openRelationships(page);
    await source(page, 'orders').click();
    await target(page, 'customers').click();
    await page.getByRole('button', { name: 'Link', exact: true }).click();
    const dialog = page.locator('[data-link-dialog]');
    await dialog.getByRole('list', { name: 'Columns of orders' }).waitFor({ timeout: 15000 });
    assert.equal(await dialog.getByRole('button', { name: 'Done', exact: true }).count(), 0, 'there is no Done step');
    assert.equal(await dialog.getByRole('button', { name: 'Add link', exact: true }).count(), 0, 'there is no Add link step');
    await dialog.getByRole('list', { name: 'Columns of orders' }).getByRole('button', { name: 'amount', exact: true }).click();
    await dialog.getByRole('list', { name: 'Columns of customers' }).getByRole('button', { name: 'name', exact: true }).click();
    await dialog.getByRole('button', { name: 'Link', exact: true }).click();
    assert.equal(await page.locator('[data-relationship="orders.amount → customers.name"]').count(), 1, 'the first pair is kept at once');
    assert.equal(await source(page, 'orders').getAttribute('aria-pressed'), 'true', 'the Source pick stays, nothing resets');
    await dialog.getByRole('list', { name: 'Columns of orders' }).getByRole('button', { name: 'order_id', exact: true }).click();
    await dialog.getByRole('list', { name: 'Columns of customers' }).getByRole('button', { name: 'customer_id', exact: true }).click();
    await dialog.getByRole('button', { name: 'Link', exact: true }).click();
    assert.equal(await page.locator('[data-relationship]').count(), 2, 'a second link on the same tables, one click each');
    assert.equal(await page.locator('[data-links]').getByText('Links (2)', { exact: true }).count(), 1);
  } finally {
    await ui.close();
  }
});

// REQ-376 (unt36b): links made on different pairs of tables all stay. Linking orders to items after orders to customers adds a second link, it does not replace the first.
test('REQ-376: a link on a second pair of tables is added beside the first, nothing is replaced and Links counts both', async () => {
  const items = 'main.s.items';
  const ui = await openUi('launch', { ...STATE, tables: { 'main.s': ['orders', 'customers', 'items'] }, columnsByTable: { ...STATE.columnsByTable,
    [items]: [{ column_name: 'sku', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'order_id', data_type: 'BIGINT', ordinal_position: 2 }] } });
  const { page } = ui;
  try {
    await openRelationships(page, ['items']);
    await source(page, 'orders').click();
    await target(page, 'customers').click();
    await page.getByRole('button', { name: 'Link', exact: true }).click();
    const dialog = page.locator('[data-link-dialog]');
    await dialog.getByRole('list', { name: 'Columns of orders' }).waitFor({ timeout: 15000 });
    await dialog.getByRole('list', { name: 'Columns of orders' }).getByRole('button', { name: 'amount', exact: true }).click();
    await dialog.getByRole('list', { name: 'Columns of customers' }).getByRole('button', { name: 'name', exact: true }).click();
    await dialog.getByRole('button', { name: 'Link', exact: true }).click();
    assert.equal(await page.locator('[data-relationship]').count(), 1, 'the first link is listed');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await target(page, 'items').click();
    await page.getByRole('button', { name: 'Link', exact: true }).first().click();
    const second = page.locator('[data-link-dialog]');
    await second.getByRole('list', { name: 'Columns of items' }).waitFor({ timeout: 15000 });
    await second.getByRole('list', { name: 'Columns of orders' }).getByRole('button', { name: 'order_id', exact: true }).click();
    await second.getByRole('list', { name: 'Columns of items' }).getByRole('button', { name: 'order_id', exact: true }).click();
    await second.getByRole('button', { name: 'Link', exact: true }).click();
    assert.equal(await page.locator('[data-relationship]').count(), 2, 'the second pair of tables adds a link, the first stays');
    assert.equal(await page.locator('[data-relationship="orders.amount → customers.name"]').count(), 1, 'the first link is still listed');
    assert.equal(await page.locator('[data-relationship="orders.order_id → items.order_id"]').count(), 1, 'the second link is listed');
    assert.equal(await page.locator('[data-links]').getByText('Links (2)', { exact: true }).count(), 1);
  } finally {
    await ui.close();
  }
});
