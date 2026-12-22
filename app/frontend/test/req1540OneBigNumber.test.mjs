import { test } from 'node:test';
import assert from 'node:assert/strict';
import { valueBlocks } from '../src/lib/valuePlain.js';

test('REQ-1540: a saved value shows one big number and no second amount box (wireframe A)', () => {
  for (const status of ['calculated', 'estimated']) assert.deepEqual(valueBlocks({ loading: false, none: false, status }), { big: true, box: false });
  assert.deepEqual(valueBlocks({ loading: false, none: true, status: 'none' }), { big: false, box: true });
  assert.deepEqual(valueBlocks({ loading: false, none: false, status: 'measured' }), { big: false, box: true });
  assert.deepEqual(valueBlocks({ loading: true, none: false, status: 'calculated' }), { big: false, box: false });
});
