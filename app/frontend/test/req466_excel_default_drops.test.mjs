import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_EXCEL_COLUMNS } from '../src/lib/docgen/docOptions.js';

test('REQ-466 the default Excel pick leaves out the dropped columns', () => {
  for (const id of ['quality', 'priority', 'best_of_best_reason', 'priority_alignment', 'strategic_alignment', 'foundations']) {
    assert.ok(!DEFAULT_EXCEL_COLUMNS.includes(id), id);
  }
});

test('REQ-466 the default Excel pick keeps the core columns', () => {
  for (const id of ['id', 'name', 'domain', 'inspire_score', 'value']) assert.ok(DEFAULT_EXCEL_COLUMNS.includes(id), id);
});

const DROPPED_HEADERS = ['Quality', 'Meets your quality bar', 'Elite Score', 'Quality Score', 'Best-of-Best Score', 'Priority', 'Value', 'Feasibility',
  'What we serve', 'How it works', 'Where the value comes from', 'Business Priority Alignment', 'Strategic Goals Alignment', 'Priority alignment', 'Strategic alignment',
  'Tables Involved', 'Data Foundations', 'Foundations', 'Primary Table', 'Suggested Grouping', 'Record Level', 'Result Database', 'Priority Reasons', 'Quality Reasons',
  'Below Bar Reason', 'Coverage Pick Reason', 'Has Genie Code', 'Best of Best', 'Best of Best Reason', 'Best of Best / below bar reason', 'Key Measure', 'Elite Status', 'Verdict',
  'Decision', 'Decision Owner', 'Decision Cadence', 'KPI', 'Value Driver', 'Evidence Columns', 'Join Path', 'Build Path', 'Red-Team Note', 'Notebook', 'Notebook link'];
const UCS = [{ No: 'N01-U01', Name: 'First', 'Business Domain': 'Ops', Subdomain: 'Flow', Statement: 's', 'Tables Involved': 'main.s.t1', 'Quality Bar': 'x', Foundations: ['F1'] }];

async function readBook(blob) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await blob.arrayBuffer());
  return wb;
}

test('REQ-466 the default workbook has no dropped column header and no Quality Bar or Foundations sheet', async () => {
  const { buildUseCasesXlsx } = await import('../src/lib/docgen/xlsxDoc.js');
  const wb = await readBook(await buildUseCasesXlsx(UCS, {}, '', null, 'xlsx'));
  const sheets = wb.worksheets.map((w) => w.name);
  assert.ok(sheets.includes('Use cases'), sheets.join());
  assert.deepEqual(sheets.filter((n) => /quality bar|foundations/i.test(n)), [], sheets.join());
  const headers = wb.getWorksheet('Use cases').getRow(1).values.filter(Boolean).map(String);
  assert.deepEqual(headers.filter((h) => DROPPED_HEADERS.includes(h)), [], headers.join());
  assert.ok(headers.includes('ID') && headers.includes('Use case'), headers.join());
  assert.deepEqual(headers.filter((h) => /notebook/i.test(h)), []);
});

test('REQ-466 the CSV of the default pick carries the same columns as the workbook Use cases sheet', async () => {
  const { buildUseCasesXlsx } = await import('../src/lib/docgen/xlsxDoc.js');
  const wb = await readBook(await buildUseCasesXlsx(UCS, {}, '', null, 'xlsx'));
  const headers = wb.getWorksheet('Use cases').getRow(1).values.filter(Boolean).map(String);
  const csv = await (await buildUseCasesXlsx(UCS, {}, '', null, 'csv')).text();
  const first = csv.replace(/^\uFEFF/, '').split(/\r?\n/)[0].split(',').map((c) => c.replace(/^"|"$/g, ''));
  assert.deepEqual(first, headers);
});
