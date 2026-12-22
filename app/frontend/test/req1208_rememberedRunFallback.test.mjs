import test from 'node:test';
import assert from 'node:assert/strict';
import { RUN_RECORD_WAIT_MS, recordWaitMsFor, unrecordedWaitOver } from '../src/lib/monitorState.js';

test('a run launched in this session waits for its launch record', () => {
  assert.equal(recordWaitMsFor(true), RUN_RECORD_WAIT_MS);
  assert.equal(unrecordedWaitOver(1000, 1001, recordWaitMsFor(true)), false);
});

test('a remembered run opened from a link falls back at the first unrecorded answer', () => {
  assert.equal(recordWaitMsFor(false), 0);
  assert.equal(unrecordedWaitOver(1000, 1000, recordWaitMsFor(false)), true);
});
