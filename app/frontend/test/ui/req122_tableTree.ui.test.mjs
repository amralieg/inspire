import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';
import { tableTree } from '../../src/lib/tableTree.js';

test.after(closeBrowser);

// REQ-122 (Amr, 12 Nov): Data Filters part 1 lists every picked table as a tree, catalog then schema then table.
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

test('REQ-122: tableTree groups full names by catalog, then schema, then table, sorted', () => {
  const tree = tableTree(['b.s2.t', 'a.s1.z', 'a.s1.y', 'a.s0.x', 'bad', 'a.s1']);
  assert.deepEqual(tree.map((c) => [c.catalog, c.count]), [['a', 3], ['b', 1]]);
  assert.deepEqual(tree[0].schemas.map((s) => [s.schema, s.tables.map((t) => t.table)]), [['s0', ['x']], ['s1', ['y', 'z']]]);
  assert.equal(tree[1].schemas[0].tables[0].full, 'b.s2.t');
  assert.deepEqual(tableTree([]), []);
});

test('REQ-122: Data Filters lists the picked tables as a catalog, schema, table tree', async () => {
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
    const tree = page.locator('[data-table-tree]');
    await tree.waitFor({ timeout: 15000 });
    await until(async () => (await tree.locator('[data-tree-level="table"]').count()) === 2, 'both picked tables are listed', 15000);
    assert.equal(await tree.locator('[data-tree-level="catalog"]').count(), 1);
    assert.equal(await tree.locator('[data-tree-level="catalog"] [data-tree-level="schema"] [data-tree-level="table"]').count(), 2, 'tables sit under their schema under their catalog');
    assert.equal(await tree.locator('[data-tree-level="schema"]').getAttribute('data-tree-name'), 's');
    assert.deepEqual(await tree.locator('[data-tree-level="table"]').evaluateAll((els) => els.map((el) => el.getAttribute('data-tree-table'))), ['main.s.customers', 'main.s.orders']);
    assert.match(await tree.innerText(), /Tables \(2\)/);
  } finally {
    await ui.close();
  }
});
