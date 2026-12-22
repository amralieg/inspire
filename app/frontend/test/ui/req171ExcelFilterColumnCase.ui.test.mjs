import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { defaultDocOptions } from '../../src/lib/docgen/docOptions.js';
import { buildDocModel } from '../../src/lib/docgen/docModel.js';
import { buildXlsx } from '../../src/lib/docgen/xlsxDoc.js';

const JSZip = createRequire(import.meta.url)('jszip');
const UCS = [
  { No: 'N01-U01', Name: 'Predict delay risk', Statement: 's', Solution: 'x', Subdomain: 'Ops', inspire_score: '9.1', domain: 'Ops' },
  { No: 'N02-U01', Name: 'Win back members', Statement: 's2', Solution: 'x', Subdomain: 'CRM', inspire_score: '8.0', domain: 'CRM' },
];
const RAW = [
  { ...UCS[0], data_filters: [{ column: 'Product', text: 'Alpha' }] },
  { ...UCS[1], data_filters: [{ column: 'product', text: 'Beta' }] },
];

test('REQ-171: one Excel column per picked filter column, whatever its spelling, each use case under it', async () => {
  const m = buildDocModel({ businessName: 'A', useCases: UCS, values: {}, options: defaultDocOptions('English') });
  const blob = await buildXlsx(m, ['id', 'name'], null, RAW);
  const zip = await JSZip.loadAsync(Buffer.from(await blob.arrayBuffer()));
  const xml = await zip.file('xl/worksheets/sheet2.xml').async('string');
  const shared = await zip.file('xl/sharedStrings.xml').async('string');
  const heads = [...shared.matchAll(/Filter: [^<]+/g)].map((x) => x[0]);
  assert.deepEqual(heads, ['Filter: Product']);
  assert.match(shared, /Alpha/);
  assert.match(shared, /Beta/);
  assert.ok(xml.length > 0);
});
