// REQ-371 (Amr): Relationships shows Source and Target table lists side by side (from the UC pick), one table picked in each, a Link button
// between them; Link opens a dialog with the two tables' column lists side by side; a column pair is linked; the links are listed; repeatable.
// (REQ-376 later made the pair one click on Link and the dialog end on Close, so no Add link or Done step; this test pins the rest.)
// Must-keep: the flow below. Must-fail (planted): a Link button that opens nothing, or a dialog that adds no pair, fails it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'customers'] },
  columnsByTable: {
    'main.s.orders': [{ column_name: 'order_id', data_type: 'BIGINT', ordinal_position: 1 }, { column_name: 'customer_id', data_type: 'BIGINT', ordinal_position: 2 }],
    'main.s.customers': [{ column_name: 'customer_id', data_type: 'BIGINT', ordinal_position: 1 }, { column_name: 'name', data_type: 'STRING', ordinal_position: 2 }],
  },
  primaryKeys: [],
};

test('REQ-371: Source and Target lists side by side, Link opens two side-by-side column lists, a pair is linked, and it repeats', async () => {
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
    await page.locator('[data-relationships]').waitFor({ timeout: 15000 });

    const open = page.getByRole('button', { name: 'Link', exact: true }).first();
    assert.equal(await open.isDisabled(), true, 'no link before a table is picked on each side');
    await page.locator('[data-list="source"]').getByRole('button', { name: 'orders', exact: true }).click();
    await page.locator('[data-list="target"]').getByRole('button', { name: 'customers', exact: true }).click();
    const sides = await page.evaluate(() => {
      const s = document.querySelector('[data-list="source"]').getBoundingClientRect();
      const t = document.querySelector('[data-list="target"]').getBoundingClientRect();
      const b = document.querySelector('[data-link-open]').getBoundingClientRect();
      return { sameRow: Math.abs(s.top - t.top) < 40, between: b.left >= s.right - 2 && b.right <= t.left + 2 };
    });
    assert.deepEqual(sides, { sameRow: true, between: true }, 'two lists on one row with Link between them');
    assert.equal(await open.isDisabled(), false);
    await open.click();

    const dialog = page.locator('[data-link-dialog]');
    const left = dialog.getByRole('list', { name: 'Columns of orders' });
    const right = dialog.getByRole('list', { name: 'Columns of customers' });
    await left.waitFor({ timeout: 15000 });
    const cols = await page.evaluate(() => {
      const [a, b] = [...document.querySelectorAll('[data-link-dialog] ul')].map((u) => u.getBoundingClientRect());
      return { sameRow: Math.abs(a.top - b.top) < 40, rightOf: b.left > a.left };
    });
    assert.deepEqual(cols, { sameRow: true, rightOf: true }, 'the two column lists sit next to each other');

    const link = dialog.getByRole('button', { name: 'Link', exact: true });
    for (const [a, b] of [['order_id', 'name'], ['customer_id', 'customer_id']]) {
      await left.getByRole('button', { name: a, exact: true }).click();
      await right.getByRole('button', { name: b, exact: true }).click();
      await link.click();
      assert.equal(await page.locator(`[data-relationship="orders.${a} → customers.${b}"]`).count(), 1, `the pair ${a} to ${b} is listed`);
    }
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    assert.equal(await page.locator('[data-link-dialog]').count(), 0, 'the dialog closes');
    assert.equal(await page.locator('[data-relationship]').count(), 2, 'both links stay listed after closing');
  } finally {
    await ui.close();
  }
});
