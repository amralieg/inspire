// UPG-05: an older run's Markdown, CSV and JSON files stay listed in the Overview Documents panel, in one "Other files" row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { overallDocsByFormat, useCaseDocFiles } from '../src/lib/artifactFiles.js';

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

// D-G17-6 (4c, REQ-570): no overall Infographics row; a saved infographic (one per use case) is listed under its use case so it can be downloaded.
test('a saved <id> <name>_infograph_en.pdf is listed under its use case and in no overall row; there is never an Infographics row', () => {
  const files = [f('AI005UC009 Find Why Orders Fail_infograph_en.pdf'), f('Acme_catalog.pdf'), f('a.xlsx')];
  const rows = overallDocsByFormat(files, ['AI005UC009']);
  assert.equal(rows.find((x) => x.id === 'infographic'), undefined, 'no overall Infographics row');
  assert.deepEqual(rows.find((x) => x.id === 'pdf').files.map((x) => x.name), ['Acme_catalog.pdf']);
  assert.ok(!rows.some((x) => x.files.some((y) => /infograph/.test(y.name))), 'in no overall row');
  assert.deepEqual(useCaseDocFiles(files, 'AI005UC009').map((x) => x.name), ['AI005UC009 Find Why Orders Fail_infograph_en.pdf']);
  assert.deepEqual(overallDocsByFormat([f('a.pdf')], []).map((x) => x.id), ['xlsx', 'pdf', 'pptx']);
});
