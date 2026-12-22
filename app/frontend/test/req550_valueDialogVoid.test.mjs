import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/valueDialogVoid.js';

test('REQ-550 valueDialogVoid', () => {
  const { fillStyle, hasVoid } = m;
  assert.equal(hasVoid(200, 600), true);
  assert.equal(hasVoid(500, 600), false);
  assert.equal(fillStyle(100, 600).justifyContent, 'center');
});
