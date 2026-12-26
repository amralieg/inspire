// REQ-622 (Amr "poor Excel, not formatted, it should contain more columns, rich user can filter etc"): the Use cases sheet is formatted
// (styled header, widths), has a filter on every header cell, and a frozen header row and ID column. The column count is capped by REQ-656.
import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { DEFAULT_EXCEL_COLUMNS } from '../src/lib/docgen/docOptions.js';

const UCS = [{ No: 'AI1-UC1', Name: 'First', 'Business Domain': 'Ops', 'Inspire Score': 8.6 }, { No: 'AI1-UC2', Name: 'Second', 'Business Domain': 'Sales', 'Inspire Score': 6.1 }];
const load = async () => {
  const model = buildDocModel({ businessName: 'B', useCases: UCS, values: {}, options: { languages: ['English'] } });
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await (await buildXlsx(model, DEFAULT_EXCEL_COLUMNS, null, UCS)).arrayBuffer());
  return wb.getWorksheet('Use cases');
};

test('REQ-622: the Use cases sheet has a filter over every header cell, a frozen header row and ID column, a styled header and sized columns', async () => {
  const ws = await load();
  const n = DEFAULT_EXCEL_COLUMNS.length;
  assert.ok(n >= 8, `more than a bare list of columns, got ${n}`);
  assert.ok(ws.autoFilter, 'an autofilter is set');
  const ref = typeof ws.autoFilter === 'string' ? ws.autoFilter : `${ws.autoFilter.from.row}:${ws.autoFilter.to.row}:${ws.autoFilter.from.column}-${ws.autoFilter.to.column}`;
  const to = typeof ws.autoFilter === 'string' ? ws.autoFilter : ws.autoFilter.to;
  assert.ok(typeof to === 'string' ? new RegExp(`^A1:[A-Z]+1$`).test(to) : (ws.autoFilter.from.column === 1 && ws.autoFilter.to.column === n && ws.autoFilter.from.row === 1), `the filter spans every column: ${ref}`);
  const view = ws.views[0];
  assert.equal(view.state, 'frozen'); assert.ok(view.ySplit >= 1 && view.xSplit >= 1, 'header row and ID column stay put');
  const h = ws.getRow(1).getCell(1);
  assert.ok(h.font?.bold, 'bold header'); assert.equal(h.fill?.type, 'pattern', 'filled header');
  assert.ok(ws.getColumn(1).width > 4 && ws.getColumn(2).width > 4, 'the ID and name columns have a set width');
});

test('REQ-622 must-keep: the header is styled on every column, not only the first', async () => {
  const ws = await load();
  for (let c = 1; c <= DEFAULT_EXCEL_COLUMNS.length; c++) assert.ok(ws.getRow(1).getCell(c).font?.bold, `header cell ${c} is bold`);
});

test('REQ-622: the By domain and Data used sheets carry a filter over every header cell too', async () => {
  const model = buildDocModel({ businessName: 'B', useCases: UCS, values: {}, options: { languages: ['English'] } });
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await (await buildXlsx(model, DEFAULT_EXCEL_COLUMNS, null, UCS)).arrayBuffer());
  for (const [name, n] of [['By domain', 5], ['Data used', 3]]) {
    const f = wb.getWorksheet(name).autoFilter;
    assert.ok(f, `${name} has an autofilter`);
    assert.ok(typeof f === 'string' ? f === `A1:${String.fromCharCode(64 + n)}1` : f.from.column === 1 && f.to.column === n, `${name} filter spans every column`);
  }
});
