import test from 'node:test';
import assert from 'node:assert/strict';
import { stageLabel } from '../src/lib/runPhases.js';

const names = ['Setup', 'Use Cases Generation', 'Use Case Generation', 'Review'];
const distinct = (label) => [...new Set(names.map(label))].filter((n) => /Generation/.test(n));

test('REQ-1556 the real stageLabel gives the two generation spellings one label', () => {
  assert.deepEqual(distinct(stageLabel), ['Use Case Generation']);
  assert.equal(stageLabel('Review'), 'Review');
  assert.equal(stageLabel(null), '');
});

test('REQ-1556 planted: a label source that passes names through lists the stage twice', () => {
  assert.equal(distinct((n) => String(n || '')).length, 2);
});
