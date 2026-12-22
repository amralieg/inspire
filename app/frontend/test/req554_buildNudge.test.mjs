import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/buildNudge.js';

test('REQ-554 buildNudge', () => {
  const { buildNudge } = m;
  assert.equal(buildNudge(3, 3), null);
  assert.equal(buildNudge(1, 5).text, 'Build another app from your use cases');
  assert.equal(buildNudge(4, 1).text, 'Add more use cases');
  assert.equal(buildNudge(1, 1).remaining, 2);
});
