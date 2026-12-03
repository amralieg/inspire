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
