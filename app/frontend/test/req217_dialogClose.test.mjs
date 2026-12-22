import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/dialogClose.js';

test('217 dialogClose', () => {
  const { closeBlockers } = m;
  assert.deepEqual(closeBlockers({ closeVisible: true, closeMs: 50 }), []);
  assert.deepEqual(closeBlockers({ closeVisible: true, closeDisabled: true, closeMs: 12000 }), ['close disabled', 'close slower than 10 s']);
});
