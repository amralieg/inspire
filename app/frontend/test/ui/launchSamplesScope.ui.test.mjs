import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-242 on the real path: a Data Filter set on a samples table, then Get Started. The run must send the scope and the label under the samples table.
const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const SOURCE = 'samples.bakehouse.sales_franchises';
const COLUMNS = ['franchiseID', 'name', 'country', 'brand_name'].map((column_name, i) => ({
  column_name, data_type: i === 0 ? 'BIGINT' : 'STRING', ordinal_position: i + 1,
}));
const STATE = {
  catalogs: ['main', 'samples'],
  schemas: { main: ['s'], samples: ['bakehouse'] },
  tables: { 'main.s': ['orders'], 'samples.bakehouse': ['sales_franchises'] },
  columnsByTable: { [SOURCE]: COLUMNS },
  valuesByColumn: { brand_name: ['Starbucks', 'Costa'] },
  readinessByFilter: { Starbucks: '120', Nobody: '0' },
  groupCountsByColumn: {
    brand_name: [{ brand_name: 'Starbucks', records: '120' }, { brand_name: 'Costa', records: '80' }],
  },
};

const sourceLeaf = (page) => page.locator(`[data-scope-table="${SOURCE}"]`);
const gridOf = (page) => page.locator(`[data-column-grid="${SOURCE}"]`);

async function pickSampleAndOpenDataFilters(page) {
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await page.locator('button[title="samples"]').click();
  await page.locator('button[title="bakehouse"]').click();
  await page.locator('button[title="sales_franchises"]').click();
  await idle(page);
  await page.getByRole('button', { name: /Advanced Settings/ }).click();
  await page.getByRole('button', { name: /Data Filters \(optional\)/ }).click();
  await sourceLeaf(page).click();
  await gridOf(page).locator('[data-scope-column="brand_name"]').waitFor({ timeout: 15000 });
}

test('a Data Filter and its label on a samples table reach 17_table_scope', async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await pickSampleAndOpenDataFilters(page);
    await page.getByRole('button', { name: 'Add row filter on brand_name' }).click();
    await page.locator('[data-scope-value="Starbucks"]').waitFor({ timeout: 15000 });
    await page.locator('[data-scope-value="Starbucks"]').click();
    await page.getByRole('button', { name: 'Add filter' }).click();

    const sent = await launchParams(page, made);
    assert.ok(sent['17_table_scope'], 'the copy path sends a Table Scope');
    const scope = JSON.parse(sent['17_table_scope']);
    assert.deepEqual(Object.keys(scope).sort(), [SOURCE, 'use_case_label'], 'the scope is keyed by the samples table the run reads, with the label');
    assert.equal(scope.use_case_label, 'Starbucks', 'the filter label is sent');
    assert.deepEqual(scope[SOURCE].rows, [{ column: 'brand_name', op: '=', values: ['Starbucks'] }]);
    assert.ok(sent['01_uc_metadata'].includes(SOURCE), 'the run reads the samples table directly');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

async function launchParams(page, made) {
  await idle(page);
  await page.getByRole('button', { name: 'Get Started' }).click();
  await until(() => made.launches.length === 1, 'the launch was sent once');
  return made.launches[0].params;
}
