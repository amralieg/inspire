import test from 'node:test';
import assert from 'node:assert/strict';
import { stageDurationsOf } from '../../src/lib/stageDurations.js';

const at = (min) => new Date(Date.UTC(2026, 11, 20, 12, 0, 0) + min * 60000).toISOString();

test('REQ-1555 a stage with idle gaps reports busy time, not first-to-last', () => {
  const steps = [
    { stage_name: 'Review', last_updated: at(0) },
    { stage_name: 'Review', last_updated: at(0.5) },
    { stage_name: 'Review', last_updated: at(47) },
    { stage_name: 'Review', last_updated: at(47.25) },
  ];
  const [row] = stageDurationsOf(steps);
  assert.equal(row.ms, 45000);
});

test('REQ-1555 a continuously busy stage keeps its full span', () => {
  const steps = [0, 1, 2].map((m) => ({ stage_name: 'Review', last_updated: at(m) }));
  assert.equal(stageDurationsOf(steps)[0].ms, 120000);
});
