import test from 'node:test'; import assert from 'node:assert/strict';
import { finishedSessions } from '../walk078pick.mjs';
test('a run in progress is never chosen, even when it is the newest', () => {
  const list = [{ session_id: 3, processing_status: 'running', completed_percent: 40 }, { session_id: 2, processing_status: 'completed', completed_percent: 100 }, { session_id: 1, processing_status: 'failed', completed_percent: 100 }];
  assert.deepEqual(finishedSessions(list), ['2']);
});
test('no finished run gives an empty list, not the newest run', () => {
  assert.deepEqual(finishedSessions([{ session_id: 5, processing_status: 'running', completed_percent: 10 }]), []);
});
test('a run finished by percent or completed_on counts', () => {
  assert.deepEqual(finishedSessions([{ session_id: 7, completed_percent: 100 }, { session_id: 8, completed_on: '2026-12-15' }]), ['7', '8']);
});
