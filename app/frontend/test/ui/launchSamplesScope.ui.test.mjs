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

const search = (page) => page.getByRole('searchbox', { name: 'Search column names' });

async function pickSampleAndOpenDataFilters(page) {
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await page.locator('button[title="samples"]').click();
  await page.locator('button[title="bakehouse"]').click();
  await page.locator('button[title="sales_franchises"]').click();
  await idle(page);
  await page.getByRole('button', { name: /Advanced Settings/ }).click();
  await page.getByRole('button', { name: /Focus on part of your data/ }).click();
  await page.getByRole('radio', { name: /Set filters by hand/ }).click();
  await search(page).waitFor({ timeout: 15000 });
  await search(page).fill('brand_name');
  await page.locator('[data-column-hit="brand_name"]').first().waitFor({ timeout: 15000 });
}

test('a Data Filter and its label on a samples table reach 17_table_scope', async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await pickSampleAndOpenDataFilters(page);
    await page.locator(`[data-column-hit="brand_name"][data-scope-row="${SOURCE}"]`).getByRole('button', { name: 'Row filter on brand_name in sales_franchises' }).click();
    await page.locator('[data-scope-value="Starbucks"]').waitFor({ timeout: 15000 });
    await page.locator('[data-scope-value="Starbucks"]').click();
    await page.getByRole('button', { name: 'Add filter' }).click();
    const row = page.getByRole('button', { name: /Name the use cases for/ });
    if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
    await page.getByRole('textbox', { name: 'Use case label', exact: true }).fill('Starbucks');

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
  await page.getByRole('button', { name: 'Start run' }).click();
  await page.locator('[data-launch-run-unsaved]').click();
  await until(() => made.launches.length === 1, 'the launch was sent once');
  return made.launches[0].params;
}
