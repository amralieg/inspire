import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/slowStep.js';

test('120 slowStep', () => {
  const { slowSteps } = m;
  assert.deepEqual(slowSteps([{ name: 'a', seconds: 10 }, { name: 'b', seconds: 12 }, { name: 'c', seconds: 600 }]), ['c']);
  assert.deepEqual(slowSteps([{ name: 'a', seconds: 10 }]), []);
});
