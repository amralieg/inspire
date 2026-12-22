// REQ-624 (Amr "Inspire branding must be there"): the Excel export carries the go/inspire name and the Nova mark (the PDF, deck and infographic are in req624Branding).
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';

const PNG = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64'));
const model = buildDocModel({ businessName: 'Example Co', useCases: [{ id: 'AI1-UC1', name: 'First', domain: 'Ops', score: 8 }], values: {}, options: { languages: ['English'] } });
// the Nova PNG is drawn in a browser, so the test hands the model its bytes (as gi1Brand does)
const open = async (nova) => JSZip.loadAsync(Buffer.from(await (await buildXlsx({ ...model, nova }, ['name'])).arrayBuffer()));

test('REQ-624 must-keep: the workbook names go/inspire and embeds the Nova image', async () => {
  const zip = await open({ bytes: PNG });
  const strings = await zip.file('xl/sharedStrings.xml').async('string');
  assert.ok(strings.includes('go/inspire'), 'the summary sheet names go/inspire');
  assert.ok(Object.keys(zip.files).some((f) => /^xl\/media\/.+\.(png|svg)$/.test(f)), 'xl/media holds the mark');
});

test('REQ-624 must-fail guard: the old product name never appears in the workbook', async () => {
  const zip = await open({ bytes: PNG });
  for (const f of Object.keys(zip.files).filter((n) => /\.xml$/.test(n))) assert.ok(!(await zip.file(f).async('string')).includes('Databricks Inspire AI'), f);
});

test('REQ-624 must-fail guard: a model with no mark bytes embeds no image, so the image check above is a real check', async () => {
  const zip = await open({ bytes: null });
  assert.ok(!Object.keys(zip.files).some((f) => /^xl\/media\//.test(f)));
  assert.ok((await zip.file('xl/sharedStrings.xml').async('string')).includes('go/inspire'), 'the name stays without the mark');
});
