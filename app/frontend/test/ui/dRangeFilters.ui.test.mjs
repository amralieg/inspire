import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import JSZip from 'jszip';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';
import { HARNESS_USE_CASE } from './implementFixtures.js';
import { buildUseCasesXlsx } from '../../src/lib/docgen/xlsxDoc.js';

test.after(closeBrowser);

const require = createRequire(import.meta.url);
const { dataFiltersOf } = require('../../../backend/lib/dataFilters');
const { parseTableScopeText } = require('../../../backend/lib/inspireJobParams');

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const STORES = 'main.s.stores';
const COL = (name, type, n) => ({ column_name: name, data_type: type, ordinal_position: n });
const STATE = {
  catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['stores'] },
  columnsByTable: { [STORES]: [COL('franchiseID', 'BIGINT', 1), COL('region', 'STRING', 2)] },
  readinessRows: [{ row_count: '1200' }],
};
const scopes = parseTableScopeText(JSON.stringify({
  [STORES]: { columns: ['franchiseID', 'region'], rows: [{ column: 'franchiseID', op: '>=', values: ['3000001'] }, { column: 'region', op: 'in', values: ['north', 'east'] }] },
})).scopes;
const FILTERS = dataFiltersOf({ primary_table: STORES, tables_involved: '' }, scopes);

test('D-RANGE: the backend hands the App the bound next to the picks', () => {
  assert.deepEqual(FILTERS, [{ column: 'franchiseID', text: '\u2265 3000001' }, { column: 'region', text: 'north, east' }]);
});

test('D-RANGE: the Data Filters view lists the franchiseID at-least filter in Your filters', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    await page.locator('button[title="stores"]').click();
    await idle(page);
    await page.getByRole('button', { name: /Advanced Settings/ }).click();
    await page.getByRole('button', { name: /Focus on part of your data/ }).click();
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    await page.getByRole('searchbox', { name: 'Search column names' }).fill('franchiseID');
    await page.locator('[data-column-hit="franchiseID"]').first().waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: 'Row filter on franchiseID in stores' }).click();
    await page.getByLabel('Operator for franchiseID in stores').selectOption({ label: 'is at least' });
    await page.getByLabel('Value for franchiseID in stores').fill('3000001');
    await page.getByRole('button', { name: 'Add value' }).click();
    await page.getByRole('button', { name: 'Add filter' }).click();
    const chip = page.locator(`[data-filters-in-use] [data-filter-table="${STORES}"][data-scope-condition="franchiseID"]`);
    await chip.waitFor({ timeout: 5000 });
    assert.match(await chip.innerText(), /franchiseID: is at least 3000001\s*stores/);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('D-RANGE: the use case page shows the bound beside the picks in its Data Filters line', async () => {
  const ui = await openUi('implement', { useCase: { ...HARNESS_USE_CASE, data_filters: FILTERS } });
  const { page } = ui;
  try {
    await page.getByRole('button', { name: 'Use case details', exact: true }).click();
    await page.getByRole('dialog', { name: /^Use case details: / }).waitFor();
    assert.equal((await page.locator('[data-data-filters]').first().innerText()).trim(), 'Data Filters: franchiseID: \u2265 3000001; region: north, east');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('D-RANGE: the catalog Excel has a Filter: franchiseID column carrying the bound and a Filter: region column carrying the picks', async () => {
  const zip = await JSZip.loadAsync(new Uint8Array(await (await buildUseCasesXlsx([{ No: 'AI1-UC1', Name: 'First', 'Business Domain': 'Ops', data_filters: FILTERS }], {}, '')).arrayBuffer()));
  const names = [...(await zip.file('xl/workbook.xml').async('string')).matchAll(/<sheet [^>]*name="([^"]+)"/g)].map((x) => x[1]);
  const sheet = await zip.file(`xl/worksheets/sheet${names.indexOf('Use cases') + 1}.xml`).async('string');
  const all = sheet + (zip.file('xl/sharedStrings.xml') ? await zip.file('xl/sharedStrings.xml').async('string') : '');
  assert.match(all, /Filter: franchiseID/);
  assert.match(all, /\u2265 3000001/);
  assert.match(all, /Filter: region/);
  assert.match(all, /north, east/);
});
