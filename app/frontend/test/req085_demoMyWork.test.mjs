import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/demoMyWork.js';

test('085 demoMyWork', () => {
  const { myWorkResponse } = m;
  assert.equal(myWorkResponse(undefined).status, 200);
  assert.deepEqual(myWorkResponse([]).items, []);
  assert.deepEqual(myWorkResponse(['a']).items, ['a']);
});
