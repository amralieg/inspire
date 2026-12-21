import test from 'node:test';
import assert from 'node:assert/strict';
import { rowLabelProblems } from '../walk562.mjs';

test('REQ-562 walk: Docs made rows must say Update Strategy Docs, others Strategy Docs', () => {
  const ok = [{ title: 'A', docsMade: true, label: 'Update Strategy Docs' }, { title: 'B', docsMade: false, label: 'Strategy Docs' }];
  assert.deepEqual(rowLabelProblems(ok), []);
  assert.equal(rowLabelProblems([{ title: 'A', docsMade: true, label: 'Strategy Docs' }]).length, 1);
  assert.equal(rowLabelProblems([{ title: 'B', docsMade: false, label: 'Update Strategy Docs' }]).length, 1);
  assert.equal(rowLabelProblems([{ title: 'B', docsMade: false, label: '' }]).length, 1);
});
