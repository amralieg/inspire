import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/valueDialogPages.js';

test('REQ-544 valueDialogPages', () => {
  const { canAccept, valueDialogPages } = m;
  const p = valueDialogPages(['a', 'b']);
  assert.deepEqual(p.map((x) => x.id), ['filter', 'kinds', 'kind:a', 'kind:b', 'story', 'terms']);
  assert.equal(p[2].title, 'a');
  assert.equal(canAccept('terms', true), true);
  assert.equal(canAccept('story', true), false);
});
