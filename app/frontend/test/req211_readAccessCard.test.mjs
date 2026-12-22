import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/readAccessCard.js';

test('211 readAccessCard', () => {
  const { missingReadGrants, needsReadAccessCard } = m;
  assert.deepEqual(missingReadGrants(['a', 'b'], ['a']), ['b']);
  assert.equal(needsReadAccessCard(['a'], ['a']), false);
});
