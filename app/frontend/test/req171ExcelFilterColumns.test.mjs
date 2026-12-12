// REQ-171: a row filter picked on a categorical column shows in the Excel file as its own column, with the picked values per use case.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildUseCasesXlsx } from '../src/lib/docgen/xlsxDoc.js';

test('REQ-171 the catalog Excel has a "Filter: <column>" column carrying each use case\'s picked values, and none without a filter', async () => {
  const ucs = [
    { No: 'AI1-UC1', Name: 'First', 'Business Domain': 'Ops', data_filters: [{ column: 'region', text: 'north, east' }] },
    { No: 'AI1-UC2', Name: 'Second', 'Business Domain': 'Ops', data_filters: [] },
  ];
  const read = async (rows) => {
    const zip = await JSZip.loadAsync(new Uint8Array(await (await buildUseCasesXlsx(rows, {}, '')).arrayBuffer()));
    const names = [...(await zip.file('xl/workbook.xml').async('string')).matchAll(/<sheet [^>]*name="([^"]+)"/g)].map((x) => x[1]);
    const sheet = await zip.file(`xl/worksheets/sheet${names.indexOf('Use cases') + 1}.xml`).async('string');
    const strings = zip.file('xl/sharedStrings.xml') ? await zip.file('xl/sharedStrings.xml').async('string') : '';
    return sheet + strings;
  };
  const withFilter = await read(ucs);
  assert.match(withFilter, /Filter: region/, 'the filtered column is a header');
  assert.match(withFilter, /north, east/, 'the picked values are in the use case row');
  const without = await read(ucs.map((u) => ({ ...u, data_filters: [] })));
  assert.doesNotMatch(without, /Filter: /, 'no filter, no filter column');
});
