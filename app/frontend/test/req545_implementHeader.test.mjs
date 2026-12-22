import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/implementHeader.js';

test('REQ-545 implementHeader', () => {
  const { headerLayout } = m;
  const l = headerLayout(['More', 'Vibe', 'Uninstall']);
  assert.deepEqual(l.row, ['Vibe', 'Uninstall', 'More']);
  assert.equal(l.position, 'under-name');
  assert.equal(l.scoreBox, false);
});
