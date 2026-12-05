// C40 walk RED T-656-01: the catalog Excel with strategy level and filter columns stays within 15-20 columns.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildUseCasesXlsx } from '../src/lib/docgen/xlsxDoc.js';

test('T-656-01: default columns plus two strategy levels and a filter are at most 20', async () => {
  const ucs = [{ No: 'AI1-UC1', Name: 'First', 'Business Domain': 'Ops', strategy_path: 'Grow > Retail; Cut cost > Ops', data_filters: [{ column: 'region', text: 'north' }] }];
  const zip = await JSZip.loadAsync(new Uint8Array(await (await buildUseCasesXlsx(ucs, {}, '')).arrayBuffer()));
  const names = [...(await zip.file('xl/workbook.xml').async('string')).matchAll(/<sheet [^>]*name="([^"]+)"/g)].map((x) => x[1]);
  const xml = await zip.file(`xl/worksheets/sheet${names.indexOf('Use cases') + 1}.xml`).async('string');
  const n = [...xml.match(/<row r="1"[^>]*>(.*?)<\/row>/s)[1].matchAll(/<c /g)].length;
  assert.ok(n >= 15 && n <= 20, `15-20 columns, got ${n}`);
});
