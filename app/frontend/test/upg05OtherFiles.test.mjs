// UPG-05: an older run's Markdown, CSV and JSON files stay listed in the Overview Documents panel, in one "Other files" row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { overallDocsByFormat } from '../src/lib/artifactFiles.js';

const f = (name) => ({ name, path: `/r/${name}` });

test('report.md + catalog.csv list under Other files; only pdf/pptx/xlsx gives no Other files row', () => {
  const old = overallDocsByFormat([f('report.md'), f('catalog.csv'), f('x.json'), f('a.pdf')], []);
  assert.deepEqual(old.map((x) => x.id), ['xlsx', 'pdf', 'pptx', 'other']);
  assert.equal(old[3].label, 'Other files');
  assert.deepEqual(old[3].files.map((x) => x.name).sort(), ['catalog.csv', 'report.md', 'x.json']);
  assert.deepEqual(overallDocsByFormat([f('a.pdf'), f('b.pptx'), f('c.xlsx')], []).map((x) => x.id), ['xlsx', 'pdf', 'pptx']);
});

test('a .docx or any other extension of an older run is listed under Other files', () => {
  const rows = overallDocsByFormat([f('case.docx'), f('notes.txt')], []);
  assert.deepEqual(rows[rows.length - 1].files.map((x) => x.name).sort(), ['case.docx', 'notes.txt']);
});

// REQ-574 C72-INFOGRAPHIC-NOT-IN-DOCLIST: a saved per-use-case infographic is listed by name under its use case; the overall rows still hide it.
import { useCaseFiles } from '../src/lib/artifactFiles.js';
test('the infographic PDF a use case saved is in that use case file list, not in U10 and not in the overall rows', () => {
  const list = [f('AI3-U7 Price Elasticity_infograph_en.pdf'), f('AI3-U7 Price Elasticity_catalog_en.pdf'), f('AI3-U70 Other_infograph_en.pdf'), f('Biz_use_cases.xlsx')];
  assert.deepEqual(useCaseFiles(list, 'AI3-U7').map((x) => x.name).sort(), ['AI3-U7 Price Elasticity_catalog_en.pdf', 'AI3-U7 Price Elasticity_infograph_en.pdf']);
  assert.deepEqual(useCaseFiles(list, 'AI3-U70').map((x) => x.name), ['AI3-U70 Other_infograph_en.pdf']);
  assert.ok(!overallDocsByFormat(list, ['AI3-U7', 'AI3-U70']).flatMap((r) => r.files).some((x) => /infograph/.test(x.name)));
});
