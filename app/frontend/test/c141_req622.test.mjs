import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildUseCasesXlsx } from '../src/lib/docgen/xlsxDoc.js';

test('REQ-622: every data sheet of the Excel has a frozen header row and a filter on every column', async () => {
  const ucs = [{ No: 'AI1-UC1', Name: 'First', 'Business Domain': 'Ops', Tables: 'a.b.c' }];
  const zip = await JSZip.loadAsync(new Uint8Array(await (await buildUseCasesXlsx(ucs, {}, '')).arrayBuffer()));
  const names = [...(await zip.file('xl/workbook.xml').async('string')).matchAll(/<sheet [^>]*name="([^"]+)"/g)].map((x) => x[1]);
  for (const name of ['Use cases', 'By domain', 'Data used']) {
    const xml = await zip.file(`xl/worksheets/sheet${names.indexOf(name) + 1}.xml`).async('string');
    assert.match(xml, /<autoFilter /, `${name} has a filter`);
    assert.match(xml, /state="frozen"/, `${name} has a frozen header`);
  }
});
