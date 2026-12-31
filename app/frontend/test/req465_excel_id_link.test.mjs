import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildUseCasesXlsx } from '../src/lib/docgen/xlsxDoc.js';

// REQ-465 (Amr): the ID column in the Excel links to the Inspire use case itself.
const sheetXml = async (blob) => {
  const zip = await JSZip.loadAsync(new Uint8Array(await blob.arrayBuffer()));
  const names = [...(await zip.file('xl/workbook.xml').async('string')).matchAll(/<sheet [^>]*name="([^"]+)"/g)].map((x) => x[1]);
  return zip.file(`xl/worksheets/sheet${names.indexOf('Use cases') + 1}.xml`).async('string');
};
const ucs = [{ No: 'AI1-UC1', Name: 'First', 'Business Domain': 'Ops' }, { No: 'AI1-UC2', Name: 'Second', 'Business Domain': 'Ops' }];

test('REQ-465: each ID cell is a link to that use case in the App run', async () => {
  const xml = await sheetXml(await buildUseCasesXlsx(ucs, {}, '', null, 'xlsx', { appUrl: 'https://app.example.com', sessionId: '77' }));
  for (const id of ucs.map((u) => u.No)) assert.match(xml, new RegExp(`HYPERLINK\\(&quot;https://app\\.example\\.com[^"]*?/77/${id}&quot;|HYPERLINK\\("https://app\\.example\\.com[^"]*?/77/${id}"`), `${id} links to its use case`);
});

test('REQ-465: with no App address the ID stays plain text, no dead link', async () => {
  const xml = await sheetXml(await buildUseCasesXlsx(ucs, {}, '', null, 'xlsx', {}));
  assert.doesNotMatch(xml, /HYPERLINK/);
});
