import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/darkTheme.js';

test('REQ-548 darkTheme', () => {
  const { darkSurface, tooDark } = m;
  assert.equal(tooDark('#000000'), true);
  assert.equal(tooDark('#1b1f27'), false);
  assert.equal(darkSurface('#050505'), '#1b1f27');
  assert.equal(darkSurface('#222831'), '#222831');
});
