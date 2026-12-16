import test from 'node:test'; import assert from 'node:assert/strict';
import { judge } from '../walkstartsync6.mjs';
const queued = { status: 409, ms: 300, text: '{"error":"spec v1 is still queued; the notebook is written after the current run"}' };
// REQ-1427: the repeat of a start whose version is still building answers 409 "still queued": that is the guard, not a failure.
test('a repeat start answering 409 still queued passes', () => {
  assert.deepEqual(judge([{ status: 202, ms: 900, follow: [{ status: 200 }] }, queued]).failures, []);
});
test('a first start answering 409 fails', () => assert.equal(judge([queued, queued]).failures.length >= 1, true));
test('a repeat start answering 500 fails', () => assert.equal(judge([{ status: 202, ms: 900 }, { status: 500, ms: 10, text: 'boom' }]).failures.length, 1));
test('a single first start answering 202 passes (--once)', () => assert.deepEqual(judge([{ status: 202, ms: 900, follow: [{ status: 200 }] }]).failures, []));
