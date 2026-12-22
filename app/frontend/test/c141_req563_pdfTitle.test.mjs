import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL(`../src/lib/docgen/${f}`, import.meta.url), 'utf8');
const doc = read('pdfDoc.js');
const pdfInfo = new Function(`${/export const pdfInfo = [\s\S]*?\n};/.exec(doc)[0].replace('export ', '')}; return pdfInfo;`)();

test('REQ-563: the PDF info names the document, in UTF-16 so any language reads in the viewer title bar', () => {
  assert.equal(pdfInfo('Hi'), '<< /Title <FEFF00480069> /Producer (go/inspire) >>');
  assert.match(pdfInfo('é'), /<FEFF00E9>/);
});

test('REQ-563: every PDF writer puts the title in the trailer and the build passes the report title to each', () => {
  assert.match(doc, /\/Root 1 0 R\$\{info \? ` \/Info \$\{info\} 0 R` : ''\}/);
  assert.match(doc, /rtl, title\);/);
  assert.match(doc, /doc\.setProperties\(\{ title \}\)/);
  assert.match(doc, /assemble\(objs, title\), lost/);
  const build = read('agentPdf.js');
  assert.match(build, /pdf\.done\(pages, m\.T\('pdf_title'\)\)/);
  assert.match(build, /m\.rtl, m\.T\('pdf_title'\)\)/);
  assert.match(build, /worker\.postMessage\(\{ done: true, title \}\)/);
  assert.match(read('pdfWorker.js'), /writer\.done\(data\.title\)/);
});
