import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { defaultDocOptions } from '../../src/lib/docgen/docOptions.js';
import { buildDocModel } from '../../src/lib/docgen/docModel.js';
import { buildXlsx } from '../../src/lib/docgen/xlsxDoc.js';

const JSZip = createRequire(import.meta.url)('jszip');
const UCS = [{ No: 'N01-U01', Name: 'Predict delay risk', Statement: 's', Solution: 'x', Subdomain: 'Ops', inspire_score: '9.1', domain: 'Ops' }];
const raw = (n) => [{ ...UCS[0], data_filters: Array.from({ length: n }, (_, i) => ({ column: `Col${i}`, text: `v${i}` })) }];

async function headCount(rawUcs) {
  const m = buildDocModel({ businessName: 'A', useCases: UCS, values: {}, options: defaultDocOptions('English') });
  const blob = await buildXlsx(m, ['id', 'name'], null, rawUcs);
  const zip = await JSZip.loadAsync(Buffer.from(await blob.arrayBuffer()));
  const xml = await zip.file('xl/worksheets/sheet2.xml').async('string');
  const row1 = xml.match(/<row r="1"[^>]*>([\s\S]*?)<\/row>/)[1];
  return [...row1.matchAll(/<c /g)].length;
}

test('REQ-656: many picked filter columns fold into one so the Use cases sheet stays within 20 columns', async () => {
  assert.ok(await headCount(raw(30)) <= 20);
});

test('REQ-656: a few filter columns keep one column each', async () => {
  assert.equal(await headCount(raw(3)), 5);
});
