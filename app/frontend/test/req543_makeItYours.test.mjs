import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/makeItYours.js';

test('REQ-543 makeItYours', () => {
  const { FIRST_START_QUESTIONS, firstStartPending, tourStops } = m;
  assert.equal(FIRST_START_QUESTIONS.length, 3);
  assert.equal(tourStops([1, 2, 3, 4, 5, 6, 7]).length, 5);
  assert.deepEqual(firstStartPending({ role: 'x' }), ['industry', 'goal']);
});
