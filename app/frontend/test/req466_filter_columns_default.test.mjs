import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { DEFAULT_EXCEL_COLUMNS, EXCEL_COLUMNS } from '../src/lib/docgen/docOptions.js';
import { buildUseCasesXlsx } from '../src/lib/docgen/xlsxDoc.js';

const header = async (ucs) => {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await (await buildUseCasesXlsx(ucs, {}, '')).arrayBuffer());
  return wb.getWorksheet('Use cases').getRow(1).values.filter(Boolean).map(String);
};
const BASE = { No: 'N01-U01', Name: 'First', 'Business Domain': 'Ops', Subdomain: 'Flow', Statement: 's' };

test('REQ-466 and REQ-171: the pick list and the default pick carry no data-filter column; a use case with no row filter gets none', async () => {
  for (const id of [...DEFAULT_EXCEL_COLUMNS, ...EXCEL_COLUMNS.map((c) => c.id)]) assert.doesNotMatch(id, /filter/i, id);
  for (const data_filters of [undefined, null, []]) {
    const h = await header([{ ...BASE, data_filters }]);
    assert.deepEqual(h.filter((c) => /filter/i.test(c)), [], h.join());
  }
});

test('REQ-466 and REQ-171 and REQ-656: only a row filter the person picked adds its own column, and the sheet stays within 15-20 columns', async () => {
  const none = await header([BASE]);
  const picked = await header([{ ...BASE, data_filters: [{ column: 'product', text: 'Tokyo Tidbits' }] }]);
  assert.deepEqual(picked.filter((c) => /filter/i.test(c)), ['Filter: product']);
  assert.deepEqual(picked.filter((c) => c !== 'Filter: product'), none);
  assert.ok(picked.length >= 15 && picked.length <= 20, `15-20 columns, got ${picked.length}`);
});
