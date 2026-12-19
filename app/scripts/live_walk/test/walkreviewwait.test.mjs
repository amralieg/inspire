// REQ-357: the review phase --wait must end when the Discover session is finished, even though the Monitor shows no "Databricks job:" line (no run id in the URL).
import test from 'node:test'; import assert from 'node:assert/strict';
import { discoverEnd } from '../walkpick.mjs';
test('a finished session ends the wait with no job line', () => {
  assert.match(discoverEnd('?', { completed_on: '2026-12-19T00:18:28.000Z', processing_status: 'done' }), /Succe/);
  assert.match(discoverEnd('?', { completed_percent: 100, processing_status: 'done' }), /Succe/);
});
test('a failed finished session ends the wait as failed', () => {
  const e = discoverEnd('?', { completed_percent: 100, processing_status: 'failed' });
  assert.ok(e); assert.doesNotMatch(e, /Succe|Terminated/);
});
test('a running session with no job line keeps waiting', () => {
  assert.equal(discoverEnd('?', { completed_percent: 40, processing_status: 'running' }), '');
  assert.equal(discoverEnd('?', null), '');
});
test('a job line still decides first', () => {
  assert.equal(discoverEnd('Terminated: Success', null), 'Terminated: Success');
  assert.equal(discoverEnd('Running', { completed_percent: 40 }), '');
});
