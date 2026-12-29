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

test('REQ-122 part 2: the column list under the tree has a tick per column, a Read in all tick and an Add row filter button per column', async () => {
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
    await page.getByRole('searchbox', { name: 'Search column names' }).fill('brand');
    const part2 = page.locator('[data-data-filters] [data-column-search]');
    await part2.getByText(/2 columns in 2 tables match/).waitFor({ timeout: 15000 });
    const hits = part2.locator('[data-column-hit="brand"]');
    assert.equal(await hits.count(), 2, 'one row per matching column');
    assert.equal(await part2.locator('[data-table-tree]').count(), 0, 'the column grid is a separate part from the tree');
    for (const table of ['orders', 'customers']) {
      assert.equal(await hits.getByRole('button', { name: `Row filter on brand in ${table}` }).count(), 1, `${table}: a row filter button on the column row`);
      assert.equal(await hits.getByRole('checkbox', { name: `Read brand in ${table}` }).count(), 1, `${table}: a tick on the column row`);
    }
    const one = hits.getByRole('checkbox', { name: 'Read brand in orders' });
    const before = await one.isChecked();
    await one.click();
    assert.equal(await one.isChecked(), !before, 'the column tick toggles');
    const all = part2.getByRole('checkbox', { name: 'Read brand in all 2 tables' });
    assert.equal(await all.count(), 1, 'one tick for all tables of the column');
    await all.check();
    assert.equal(await hits.getByRole('checkbox', { name: /^Read brand in / }).evaluateAll((els) => els.every((el) => el.checked)), true, 'ticking all selects every table column');
    await all.uncheck();
    assert.equal(await hits.getByRole('checkbox', { name: /^Read brand in / }).evaluateAll((els) => els.every((el) => !el.checked)), true, 'unticking all clears every table column');
    await hits.getByRole('button', { name: 'Row filter on brand in orders' }).click();
    await page.getByRole('group', { name: 'New row filter on brand in orders' }).waitFor({ timeout: 5000 });
  } finally {
    await ui.close();
  }
});
