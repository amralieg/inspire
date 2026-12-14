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

// C72-INFOGRAPHIC-NOT-IN-DOCLIST (REQ-574): a saved infographic (one per use case) is listed, in its own row, so it can be downloaded.
test('a saved <id> <name>_infograph_en.pdf is listed under Infographics and not under PDF; with none saved there is no such row', () => {
  const rows = overallDocsByFormat([f('AI005UC009 Find Why Orders Fail_infograph_en.pdf'), f('Acme_catalog.pdf'), f('a.xlsx')], ['AI005UC009']);
  const info = rows.find((x) => x.id === 'infographic');
  assert.ok(info, 'must-fail before: the infograph was filtered out of every row');
  assert.deepEqual(info.files.map((x) => x.name), ['AI005UC009 Find Why Orders Fail_infograph_en.pdf']);
  assert.deepEqual(rows.find((x) => x.id === 'pdf').files.map((x) => x.name), ['Acme_catalog.pdf']);
  // must-keep: no infograph, no row (the three overall rows only)
  assert.deepEqual(overallDocsByFormat([f('a.pdf')], []).map((x) => x.id), ['xlsx', 'pdf', 'pptx']);
});
