import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todoCountShown } from '../src/modes.js';

test('REQ-086: the to-do card drops its count when the plan card under it shows the same one', () => {
  const base = { decided: true, loaded: {}, waiting: 6, planCard: false, planDecided: false };
  assert.equal(todoCountShown(base), true);
  assert.equal(todoCountShown({ ...base, planCard: true, planDecided: true }), false);
  assert.equal(todoCountShown({ ...base, planCard: true, planDecided: false }), true);
  assert.equal(todoCountShown({ ...base, waiting: null }), false);
  assert.equal(todoCountShown({ ...base, loaded: null }), false);
});
