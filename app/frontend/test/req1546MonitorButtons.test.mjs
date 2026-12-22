import test from 'node:test';
import assert from 'node:assert/strict';
import { monitorMenuItems } from '../src/lib/runTitle.js';

const base = { showcase: '', sessionId: 's1', hasSession: true, onOpenRuns: () => {}, totalCount: 3, isFailed: false, isComplete: false, canRunAgain: true, hasPrimary: false, busy: false, runAgain: () => {}, openLog() {}, openDurations() {} };

test('REQ-1546: the monitor actions are a flat list of labelled buttons, each wired to its handler', () => {
  const labels = (o) => monitorMenuItems({ ...base, ...o }).map((i) => i.label);
  assert.deepEqual(labels({}), ['All runs of this session', 'Run log', 'Stage durations']);
  assert.deepEqual(labels({ isComplete: true }).slice(-1), ['Start a new run']);
  assert.deepEqual(labels({ isFailed: true }).slice(-1), ['Run again']);
  assert.ok(!labels({ isFailed: true, hasPrimary: true }).includes('Run again'));
  assert.deepEqual(labels({ showcase: 'x', totalCount: 0 }), []);
  let ran = 0;
  monitorMenuItems({ ...base, isComplete: true, runAgain: () => { ran++; } }).pop().onSelect();
  monitorMenuItems({ ...base, isComplete: true, busy: true, runAgain: () => { ran++; } }).pop().onSelect();
  assert.equal(ran, 1);
});
