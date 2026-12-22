import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import JSZip from 'jszip';
import { pdfFromImages } from '../src/lib/docgen/pdfDoc.js';
import { buildUseCasesXlsx } from '../src/lib/docgen/xlsxDoc.js';

test('REQ-624: the Excel file itself carries the go/inspire name as author and company', async () => {
  const zip = await JSZip.loadAsync(new Uint8Array(await (await buildUseCasesXlsx([{ No: 'AI1-UC1', Name: 'First' }], {}, '')).arrayBuffer()));
  const core = await zip.file('docProps/core.xml').async('string');
  const app = await zip.file('docProps/app.xml').async('string');
  assert.match(core, /go\/inspire/);
  assert.match(app, /<Company>go\/inspire<\/Company>/);
});

test('REQ-624: the PDF and the PowerPoint file set go/inspire as their author', () => {
  const read = (f) => readFileSync(new URL(`../src/lib/docgen/${f}`, import.meta.url), 'utf8');
  assert.match(read('pdfDoc.js'), /setProperties\(.*author: BRAND_NAME/);
  assert.match(read('agentPptx.js'), /pptx\.author = BRAND_NAME/);
});

test('REQ-624: a PDF written from page images names go/inspire in its document info', async () => {
  const text = Buffer.from(await pdfFromImages([])).toString('latin1');
  assert.match(text, /go\/inspire/);
  const read = readFileSync(new URL('../src/lib/docgen/pdfDoc.js', import.meta.url), 'utf8');
  assert.match(read, /\/Info \$\{info\} 0 R/);
});
