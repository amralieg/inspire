import test from 'node:test';
import assert from 'node:assert/strict';
import { findScope } from '../src/lib/findScope.js';

test('REQ-643: ticked catalogs the person can read are the scope', () => {
  assert.deepEqual(findScope(['a', 'b'], ['a', 'b', 'c']), ['a', 'b']);
});

test('REQ-643: a ticked catalog that is no longer readable never reaches the scope', () => {
  assert.deepEqual(findScope(['a', 'gone'], ['a', 'c']), ['a']);
});

test('REQ-643: nothing ticked, or only unreadable ticks, means every readable catalog', () => {
  assert.deepEqual(findScope([], ['a', 'c']), ['a', 'c']);
  assert.deepEqual(findScope(['gone'], ['a', 'c']), ['a', 'c']);
});
