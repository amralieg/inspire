import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-362 (Amr): picking a table lists the table it relates to with the matching columns; the person can add, remove and change a relationship before Run.
const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const DECLARED = 'orders.customer_id → customers.customer_id';
const col = (column_name, ordinal_position) => ({ column_name, data_type: 'BIGINT', ordinal_position });
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'customers', 'refunds'] },
  columnsByTable: {
    'main.s.orders': [col('order_id', 1), col('customer_id', 2), col('amount', 3)],
    'main.s.customers': [col('customer_id', 1), col('name', 2)],
    'main.s.refunds': [col('refund_id', 1)],
  },
  statements: { 'AS ref_table': (_sql, parameters) => ({ rows: parameters.find((p) => p.name === 't').value === 'orders'
    ? [{ column_name: 'customer_id', ref_catalog: 'main', ref_schema: 's', ref_table: 'customers', ref_column: 'customer_id' }] : [] }) },
  primaryKeys: [],
};
const source = (page, name) => page.locator('[data-list="source"]').getByRole('button', { name, exact: true });
const target = (page, name) => page.locator('[data-list="target"]').getByRole('button', { name, exact: true });

async function open(page) {
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await page.locator('button[title="main"]').click();
  await page.locator('button[title="s"]').click();
  for (const t of ['orders', 'customers', 'refunds']) await page.locator(`button[title="${t}"]`).click();
  await idle(page);
  await page.getByRole('button', { name: /Advanced Settings/ }).click();
  await page.getByRole('button', { name: /Focus on part of your data/ }).click();
  await page.getByRole('radio', { name: /Set filters by hand/ }).click();
  await page.locator('[data-relationships]').waitFor({ timeout: 15000 });
}

test('REQ-362: a picked table lists its related table with the matching columns; the person adds it, adds a pair of their own, and removes one', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await open(page);
    await source(page, 'orders').click();
    await target(page, 'customers').click();
    await page.getByRole('button', { name: 'Link', exact: true }).click();
    const dialog = page.locator('[data-link-dialog]');
    await dialog.getByRole('list', { name: 'Columns of orders' }).waitFor({ timeout: 15000 });
    assert.equal(await dialog.locator(`[data-suggested-link="${DECLARED}"]`).count(), 1, 'the related table is offered with its matching columns');
    assert.equal(await page.locator(`[data-relationship="${DECLARED}"]`).count(), 0, 'a suggestion is not kept until the person adds it');
    await dialog.getByRole('button', { name: `Add suggested link ${DECLARED}` }).click();
    await dialog.getByRole('list', { name: 'Columns of orders' }).getByRole('button', { name: 'amount', exact: true }).click();
    await dialog.getByRole('list', { name: 'Columns of customers' }).getByRole('button', { name: 'name', exact: true }).click();
    await dialog.getByRole('button', { name: 'Link', exact: true }).click();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    assert.equal(await page.locator(`[data-relationship="${DECLARED}"]`).count(), 1, 'the suggested relationship is kept');
    assert.equal(await page.locator('[data-relationship="orders.amount → customers.name"]').count(), 1, 'the person-made relationship is kept');
    await page.getByRole('button', { name: `Remove relationship ${DECLARED}` }).click();
    assert.equal(await page.locator(`[data-relationship="${DECLARED}"]`).count(), 0, 'a relationship can be removed');
    assert.equal(await page.locator('[data-relationship="orders.amount → customers.name"]').count(), 1, 'removing one keeps the other');
  } finally {
    await ui.close();
  }
});

test('REQ-362 (must-keep): a table with no relation to the pick gets no suggestion, and nothing is linked until the person says so', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await open(page);
    await source(page, 'orders').click();
    await target(page, 'refunds').click();
    await page.getByRole('button', { name: 'Link', exact: true }).click();
    const dialog = page.locator('[data-link-dialog]');
    await dialog.getByRole('list', { name: 'Columns of refunds' }).waitFor({ timeout: 15000 });
    assert.equal(await dialog.locator('[data-suggested-link]').count(), 0, 'no related columns, no suggestion');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    assert.equal(await page.locator('[data-relationship]').count(), 0, 'no link was made on its own');
  } finally {
    await ui.close();
  }
});

test('REQ-362: the person changes a kept relationship to other columns; the old pair is replaced, not duplicated', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await open(page);
    await source(page, 'orders').click();
    await target(page, 'customers').click();
    await page.getByRole('button', { name: 'Link', exact: true }).click();
    const dialog = page.locator('[data-link-dialog]');
    await dialog.getByRole('list', { name: 'Columns of orders' }).waitFor({ timeout: 15000 });
    await dialog.getByRole('button', { name: `Add suggested link ${DECLARED}` }).click();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await page.getByRole('button', { name: `Change relationship ${DECLARED}` }).click();
    await dialog.getByRole('list', { name: 'Columns of orders' }).waitFor({ timeout: 15000 });
    await dialog.getByRole('list', { name: 'Columns of orders' }).getByRole('button', { name: 'amount', exact: true }).click();
    await dialog.getByRole('list', { name: 'Columns of customers' }).getByRole('button', { name: 'name', exact: true }).click();
    await dialog.getByRole('button', { name: 'Link', exact: true }).click();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    assert.equal(await page.locator(`[data-relationship="${DECLARED}"]`).count(), 0, 'the old pair is gone');
    assert.equal(await page.locator('[data-relationship="orders.amount → customers.name"]').count(), 1, 'the changed pair is kept');
    assert.equal(await page.locator('[data-relationship]').count(), 1, 'one link, not two');
  } finally {
    await ui.close();
  }
});

test('REQ-362: Run carries the relationship the person added and the one they changed, and not the pair that was replaced', async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await open(page);
    await source(page, 'orders').click();
    await target(page, 'customers').click();
    await page.getByRole('button', { name: 'Link', exact: true }).click();
    const dialog = page.locator('[data-link-dialog]');
    const orders = dialog.getByRole('list', { name: 'Columns of orders' });
    const customers = dialog.getByRole('list', { name: 'Columns of customers' });
    await orders.waitFor({ timeout: 15000 });
    await dialog.getByRole('button', { name: `Add suggested link ${DECLARED}` }).click();
    await orders.getByRole('button', { name: 'order_id', exact: true }).click();
    await customers.getByRole('button', { name: 'customer_id', exact: true }).click();
    await dialog.getByRole('button', { name: 'Link', exact: true }).click();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    assert.equal(await page.locator('[data-relationship]').count(), 2, 'one suggested and one new relationship are kept');
    await page.getByRole('button', { name: `Change relationship ${DECLARED}` }).click();
    await orders.waitFor({ timeout: 15000 });
    await orders.getByRole('button', { name: 'amount', exact: true }).click();
    await customers.getByRole('button', { name: 'name', exact: true }).click();
    await dialog.getByRole('button', { name: 'Link', exact: true }).click();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await page.getByRole('button', { name: 'Start run' }).click();
    await page.getByRole('button', { name: 'Run without saving' }).click();
    await until(() => made.launches.length === 1, 'the launch was sent once');
    const sent = JSON.parse(made.launches[0].params['18_table_relationships']).filter((j) => !j.removed)
      .map((j) => `${j.from.table}.${j.from.column}>${j.to.table}.${j.to.column}`).sort();
    assert.deepEqual(sent, ['main.s.orders.amount>main.s.customers.name', 'main.s.orders.order_id>main.s.customers.customer_id']);
  } finally {
    await ui.close();
  }
});
