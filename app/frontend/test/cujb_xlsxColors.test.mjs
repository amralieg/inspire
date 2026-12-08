// REQ-631 (C49 CUJ-B colors): the Excel export wears the metric colours: Summary total value red, year amounts red, the score number blue (its tier stays in the fill and the Quality column).
import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { DEFAULT_EXCEL_COLUMNS } from '../src/lib/docgen/docOptions.js';
import { METRIC_HEX } from '../src/lib/metricStyle.js';

const RED = `FF${METRIC_HEX.value.slice(1)}`; const BLUE = `FF${METRIC_HEX.score.slice(1)}`;
const UCS = [{ No: 'AI1-UC1', Name: 'First', 'Business Domain': 'Ops', 'Inspire Score': 8.6 }, { No: 'AI1-UC2', Name: 'Second', 'Business Domain': 'Sales', 'Inspire Score': 6.1 }];

test('Excel: Summary total value, Use cases year amounts and score numbers carry the metric colours', async () => {
  const model = buildDocModel({ businessName: 'B', useCases: UCS, values: {}, options: { languages: ['English'] } });
  const yearly = [1, 2, 3].map((year) => ({ year, low: 1000 * year, likely: 2000 * year, high: 3000 * year }));
  model.total = { ...model.total, text: '$103.2K', currency: 'USD', amount: 103200 };
  model.useCases.forEach((u) => { u.value = { text: '$51.6K', amount: 51600, currency: 'USD', status: 'estimated', yearly }; });
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await (await buildXlsx(model, DEFAULT_EXCEL_COLUMNS, null, UCS)).arrayBuffer());
  assert.equal(wb.getWorksheet('Summary').getCell('B9').font?.color?.argb, RED, 'Summary total value');
  const ws = wb.getWorksheet('Use cases'); const at = (id) => DEFAULT_EXCEL_COLUMNS.indexOf(id) + 1;
  for (const r of [2, 3]) {
    for (const id of ['value', 'y1', 'y2', 'y3']) assert.equal(ws.getCell(r, at(id)).font?.color?.argb, RED, `${id} row ${r}`);
    assert.equal(ws.getCell(r, at('inspire_score')).font?.color?.argb, BLUE, `score row ${r}`);
  }
});
