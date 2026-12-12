// GR-4 (REQ-632): the run-level Download (Catalog Excel, Strategy PDF, Strategy PowerPoint) is one small helper over the existing
// document path: runDownload.js calls generateDocs with defaultDocOptions and planFiles; it never builds a second generator.
// The browser cases (menus, the three files, no dialog) are in test/ui/gr4RunDownload.ui.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = (f) => new URL(`../src/${f}`, import.meta.url);
const read = (f) => (fs.existsSync(src(f)) ? fs.readFileSync(src(f), 'utf8') : null);

test('GR-4 3: the run download reuses the document generator: no new PowerPoint or PDF builder of its own', () => {
  const s = read('lib/docgen/runDownload.js');
  assert.ok(s, 'src/lib/docgen/runDownload.js exists');
  assert.doesNotMatch(s, /new PptxGenJS|new jsPDF/, 'no second generator');
  assert.match(s, /\bgenerateDocs\b/, 'it calls generateDocs');
  assert.match(s, /\bdefaultDocOptions\b/, 'it starts from the default document options');
  assert.match(s, /\bplanFiles\b/, 'file names follow planFiles');
});

test('GR-4 3: the Runs page rows and the Review run header both use the one run download helper', () => {
  for (const f of ['pages/ChoosePage.jsx', 'components/results/RunHeader.jsx']) {
    assert.match(read(f), /runDownload/i, `${f} uses the run download helper (or its one menu component)`);
    assert.doesNotMatch(read(f), /new PptxGenJS|new jsPDF/, `${f} builds no document itself`);
  }
});

// REQ-632: "add download Catalog (Excel), Strategy (PDF/PPTX) at the run level": the run download offers exactly these three files.
test('REQ-632: the run download offers Catalog (Excel), Strategy (PDF) and Strategy (PowerPoint)', async () => {
  const { RUN_DOWNLOADS } = await import('../src/lib/docgen/runDownload.js');
  assert.deepEqual(RUN_DOWNLOADS.map((d) => d.kind), ['xlsx', 'pdf', 'pptx']);
  assert.match(RUN_DOWNLOADS[0].label, /Catalog/);
  assert.match(RUN_DOWNLOADS[1].label, /Strategy/);
  assert.match(RUN_DOWNLOADS[2].label, /Strategy/);
});
