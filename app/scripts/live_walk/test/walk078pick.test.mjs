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
import { liveUseCase, liveUseCases, verdictOf } from '../walk078pick.mjs';
test('Build next needs a live MVP: the first ready use case across finished runs is chosen', () => {
  const histories = [['4', { latest: [{ use_case_id: 'a', status: 'building' }, { use_case_id: 'b', status: 'uninstalled' }] }], ['3', { latest: [{ use_case_id: 'c', status: 'ready_with_warnings' }] }]];
  assert.deepEqual(liveUseCase(histories), { sid: '3', id: 'c' });
});
test('no live MVP in any run gives null, never a not-live use case', () => {
  assert.equal(liveUseCase([['4', { latest: [{ use_case_id: 'a', status: 'failed' }] }], ['5', null]]), null);
});
test('a row the App data cannot show is BLOCKED, not PASS and not red', () => {
  assert.equal(verdictOf({ failures: [], blocked: 'no live MVP', consoleErrors: [], pageErrors: [], badResponses: [] }), 'BLOCKED');
  assert.equal(verdictOf({ failures: ['x'], blocked: 'no live MVP', consoleErrors: [], pageErrors: [], badResponses: [] }), 'FAIL');
  assert.equal(verdictOf({ failures: [], consoleErrors: [], pageErrors: [], badResponses: ['500 /api'] }), 'FAIL');
  assert.equal(verdictOf({ failures: [], consoleErrors: [], pageErrors: [], badResponses: [] }), 'PASS');
});
test('every live use case is offered, so the walk can skip a live MVP that shares no tables with a sibling (REQ-078 R08)', () => {
  const histories = [['4', { latest: [{ use_case_id: 'a', status: 'ready' }, { use_case_id: 'x', status: 'building' }, { use_case_id: 'b', status: 'ready_with_warnings' }] }], ['3', { latest: [{ use_case_id: 'c', status: 'ready' }] }]];
  assert.deepEqual(liveUseCases(histories), [{ sid: '4', id: 'a' }, { sid: '4', id: 'b' }, { sid: '3', id: 'c' }]);
});
