import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/aiIndicator.js';

test('REQ-553 aiIndicator', () => {
  const { aiIndicator } = m;
  assert.equal(aiIndicator({ inFlight: 0, error: '' }).show, false);
  assert.equal(aiIndicator({ inFlight: 2, error: '' }).text, '2 AI calls running');
  assert.equal(aiIndicator({ inFlight: 1, error: 'x' }).tone, 'error');
});
