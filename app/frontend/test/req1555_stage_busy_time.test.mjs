import test from 'node:test';
import assert from 'node:assert/strict';
import { stageDurationsOf } from '../src/lib/stageDurations.js';

const at = (min) => new Date(Date.UTC(2026, 11, 20, 10, min)).toISOString();

test('REQ-1555 a stage with idle gaps reports busy time, not first-to-last', () => {
  const rows = stageDurationsOf([
    { stage_name: 'Review', last_updated: at(0) },
    { stage_name: 'Review', last_updated: at(1) },
    { stage_name: 'Review', last_updated: at(48) },
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].ms, 60000);
});

test('REQ-1555 steady saves add up in full', () => {
  const rows = stageDurationsOf([0, 1, 2, 3].map((m) => ({ stage_name: 'Review', last_updated: at(m) })));
  assert.equal(rows[0].ms, 180000);
});
