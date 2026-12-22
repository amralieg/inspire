import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeNewDocs } from '../src/lib/resultsView.js';

test('REQ-504 generated docs reach Assets as a clean unique list of paths', () => {
  assert.deepEqual(mergeNewDocs(['a.pdf', 'b.pdf'], ['b.pdf', '', null, 7, 'c.xlsx'], undefined), ['a.pdf', 'b.pdf', 'c.xlsx']);
  assert.deepEqual(mergeNewDocs(), []);
});
