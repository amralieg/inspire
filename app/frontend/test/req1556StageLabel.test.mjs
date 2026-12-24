import test from 'node:test';
import assert from 'node:assert/strict';
import { stageLabel } from '../src/lib/runPhases.js';

test('REQ-1556 both agent spellings of the generation stage read as one label', () => {
  assert.equal(stageLabel('Use Cases Generation'), 'Use Case Generation');
  assert.equal(stageLabel('Use Case Generation'), 'Use Case Generation');
  assert.equal(new Set(['Use Cases Generation', 'Use Case Generation'].map(stageLabel)).size, 1);
  assert.equal(stageLabel('Review'), 'Review');
  assert.equal(stageLabel(null), '');
});
