import test from 'node:test';
import assert from 'node:assert/strict';
import { rowLabelProblems } from '../walk562.mjs';

test('REQ-562 walk: Docs made rows must say Re-generate docs, others Generate docs', () => {
  const ok = [{ title: 'A', docsMade: true, label: 'Re-generate docs' }, { title: 'B', docsMade: false, label: 'Generate docs' }];
  assert.deepEqual(rowLabelProblems(ok), []);
  assert.equal(rowLabelProblems([{ title: 'A', docsMade: true, label: 'Generate docs' }]).length, 1);
  assert.equal(rowLabelProblems([{ title: 'B', docsMade: false, label: 'Re-generate docs' }]).length, 1);
  assert.equal(rowLabelProblems([{ title: 'B', docsMade: false, label: '' }]).length, 1);
});
