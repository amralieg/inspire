import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-305 (row-named split of launchTableScope.ui.test.mjs): Data Filters lists exactly the tables picked.
const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const ORDERS = 'main.s.orders';
const RETURNS = 'main.s.returns';
const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 1280, height: 800 }];
const ORDER_COLUMNS = ['brand_name', 'location', 'total_sales', 'store_id'].map((column_name, i) => ({
  column_name, data_type: i === 2 ? 'DOUBLE' : 'STRING', ordinal_position: i + 1,
}));
const RETURN_COLUMNS = ['brand_name', 'reason'].map((column_name, i) => ({ column_name, data_type: 'STRING', ordinal_position: i + 1 }));
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'returns'] },
  columnsByTable: { [ORDERS]: ORDER_COLUMNS, [RETURNS]: RETURN_COLUMNS },
  valuesByColumn: { brand_name: ['Northwind', 'Costa'] },
  readinessByFilter: { Northwind: '120', Costa: '80', Nobody: '0' },
  groupCountsByColumn: {
    brand_name: [{ brand_name: 'Northwind', records: '120' }, { brand_name: 'Costa', records: '80' },
      { brand_name: 'Tokyo Tidbits', records: '60' }, { brand_name: 'Golden Gate Ginger', records: '40' }],
    location: [{ location: 'Store 1', records: '40' }, { location: 'Store 2', records: '30' }],
  },
};
const search = (page) => page.getByRole('searchbox', { name: 'Search column names' });
const rowsListed = (page, column) => page.locator(`[data-column-hit="${column}"][data-scope-row]`)
  .evaluateAll((els) => els.map((el) => el.getAttribute('data-scope-row')).sort());

async function findColumn(page, column) {
  await search(page).fill(column);
  await page.locator(`[data-column-hit="${column}"]`).first().waitFor({ timeout: 15000 });
}

// REQ-305: the search lists only the tables the Launch picks read, the same pickedScope the run reads.
async function pickThen(page, pick) {
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await pick(page);
  await idle(page);
  await page.getByRole('button', { name: /Advanced Settings/ }).click();
  await page.getByRole('button', { name: /Focus on part of your data/ }).click(); await page.getByRole('radio', { name: /Set filters by hand/ }).click(); // REQ-612 G2: by hand shows the column search
  await search(page).waitFor({ timeout: 15000 });
  await findColumn(page, 'brand_name');
}

test('REQ-305 a table picked under its schema, with the catalog picked: the search lists that one table, not the other tables of the schema', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await pickThen(page, async (p) => {
      await p.locator('button[title="main"]').click();
      await p.locator('button[title="s"]').click();
      await p.locator('button[title="orders"]').click();
    });
    for (const size of VIEWPORTS) {
      await page.setViewportSize(size);
      await until(async () => (await rowsListed(page, 'brand_name')).length >= 1, 'the search settles', 15000);
      assert.deepEqual(await rowsListed(page, 'brand_name'), [ORDERS], `${size.width}x${size.height}: only the picked table`);
    }
  } finally {
    await ui.close();
  }
});

test('REQ-305 a schema picked whole: the search lists every table of that schema, at 1440x900 and 1280x800', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await pickThen(page, async (p) => {
      await p.locator('button[title="main"]').click();
      await p.locator('button[title="s"]').click();
    });
    for (const size of VIEWPORTS) {
      await page.setViewportSize(size);
      await until(async () => (await rowsListed(page, 'brand_name')).length === 2, 'both tables of the schema are listed', 15000);
      assert.deepEqual(await rowsListed(page, 'brand_name'), [ORDERS, RETURNS], `${size.width}x${size.height}: the schema is read whole`);
    }
  } finally {
    await ui.close();
  }
});

test('REQ-305 a catalog picked whole: the search lists every table of every schema in it, at 1440x900 and 1280x800', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await pickThen(page, async (p) => { await p.locator('button[title="main"]').click(); });
    for (const size of VIEWPORTS) {
      await page.setViewportSize(size);
      await until(async () => (await rowsListed(page, 'brand_name')).length === 2, 'both tables of the catalog are listed', 15000);
      assert.deepEqual(await rowsListed(page, 'brand_name'), [ORDERS, RETURNS], `${size.width}x${size.height}: a whole catalog is read whole`);
    }
  } finally {
    await ui.close();
  }
});
