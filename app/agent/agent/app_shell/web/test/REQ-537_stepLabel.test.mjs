import test from 'node:test';
import assert from 'node:assert/strict';
import { stepLabel, stepsOf } from '../src/focus.js';

test('the wizard names its place in at most five steps', () => {
  const steps = [{ kind: 'a' }, { kind: 'b' }, { kind: 'decide' }];
  assert.equal(stepLabel(steps, 1), 'Step 2 of 3');
  assert.equal(stepLabel(steps, 9), 'Step 3 of 3');
  assert.equal(stepLabel([], 0), '');
  assert.deepEqual(stepsOf({ steps: Array.from({ length: 6 }, () => ({ kind: 'decide' })) }), []);
});
