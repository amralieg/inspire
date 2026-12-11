// REQ-624: go/inspire branding (name and Nova mark) is on the Excel Summary, as it is on the PDF, PPTX and infographic (those are pinned in c25AgentPdf, c25AgentPptx, c34InfogSpread).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';

const PNG = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64'));

test('REQ-624: the Excel Summary carries the go/inspire name in B1 and the Nova image', async () => {
  const model = buildDocModel({ businessName: 'Acme', useCases: [{ id: 'AI1-UC1', name: 'Predict churn', domain: 'Sales', score: 8.2 }], values: {}, options: { languages: ['English'] } });
  const zip = await createRequire(import.meta.url)('jszip').loadAsync(Buffer.from(await (await buildXlsx({ ...model, nova: { bytes: PNG } }, ['name'])).arrayBuffer()));
  const strings = await zip.file('xl/sharedStrings.xml').async('string');
  assert.ok(strings.includes('<t>go/inspire</t>'), 'the Summary names go/inspire');
  assert.ok(Object.keys(zip.files).some((f) => /^xl\/media\/.+\.png$/.test(f)), 'the Nova mark is embedded as an image');
});
