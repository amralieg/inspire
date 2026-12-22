import test from 'node:test';
import assert from 'node:assert/strict';

test('REQ-1556 the Monitor stage list names the generation stage once, whichever spelling the agent sent', async () => {
  const { stageLabel } = await import('../../src/lib/runPhases.js');
  const sent = ['Use Cases Generation', 'Use Case Generation', 'Use Cases Generation', 'Goal Filtering', '', null];
  const listed = [...new Set(sent.map((name) => stageLabel(name) || 'Pipeline'))];
  assert.deepEqual(listed, ['Use Case Generation', 'Goal Filtering', 'Pipeline']);
});
