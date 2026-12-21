// REQ-600: "Let Inspire decide" and "Let me choose" differ only in the data choice; the step list after it is the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stepsOf, PATH_DISCOVER, PATH_MATCH, DATA_FIND, DATA_CHOOSE, STEP } from '../../src/lib/startWizard.js';

test('REQ-600 must-keep: the Discover path has one step list, whichever data choice is made', () => {
  const find = stepsOf(PATH_DISCOVER, DATA_FIND);
  const choose = stepsOf(PATH_DISCOVER, DATA_CHOOSE);
  assert.deepEqual(find, choose);
  for (const s of [STEP.links, STEP.domains, STEP.review]) assert.ok(find.includes(s), `step ${s} present`);
});

test('REQ-600 must-fail: a path that really differs (match) is told apart, so a planted split would be caught', () => {
  assert.notDeepEqual(stepsOf(PATH_MATCH), stepsOf(PATH_DISCOVER));
  assert.ok(stepsOf(PATH_MATCH).length > stepsOf(PATH_DISCOVER).length);
});
