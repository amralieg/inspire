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

test('REQ-122 part 1: the Data filter lists every picked table in a catalog, schema, table hierarchy with counts', async () => {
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
    const tree = page.locator('[data-section="data-filter"] [data-table-tree]');
    assert.match(await tree.locator('p').first().innerText(), /^Tables \(2\)$/, 'part 1 counts every picked table');
    const nodes = await tree.locator('[data-tree-level]').evaluateAll((els) => els.map((el) => [el.getAttribute('data-tree-level'), el.getAttribute('data-tree-name') || el.getAttribute('data-tree-table'), el.parentElement.closest('[data-tree-level]')?.getAttribute('data-tree-level') || '']));
    assert.deepEqual(nodes.filter((n) => n[0] === 'catalog'), [['catalog', 'main', '']], 'catalog level lists each catalog at the top');
    assert.deepEqual(nodes.filter((n) => n[0] === 'schema'), [['schema', 's', 'catalog']], 'schemas sit inside their catalog');
    assert.deepEqual(nodes.filter((n) => n[0] === 'table'), [['table', 'main.s.customers', 'schema'], ['table', 'main.s.orders', 'schema']], 'tables sit inside their schema, all picked tables listed');
    assert.match(await tree.locator('[data-tree-level="catalog"][data-tree-name="main"] > summary').innerText(), /^main \(2\)$/, 'catalog count');
    assert.match(await tree.locator('[data-tree-level="schema"][data-tree-name="s"] > summary').innerText(), /^s \(2\)$/, 'schema count');
  } finally {
    await ui.close();
  }
});
