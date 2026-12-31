import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isUnrecordedRefusal, unrecordedWaitOver, RUN_RECORD_WAIT_MS } from '../src/lib/monitorState.js';

const MONITOR = readFileSync(fileURLToPath(new URL('../src/pages/MonitorPage.jsx', import.meta.url)), 'utf8');
const NOT_SENT = { status: 403, body: null, message: 'Credential was not sent or was of an unsupported type for this API.' };

function monitorShows(err, firstAnsweredAt, now) {
  if (!isUnrecordedRefusal(err)) return 'refusal';
  return unrecordedWaitOver(firstAnsweredAt, now) ? 'refusal' : 'starting';
}

test('REQ-188: Monitor shows Starting, not the red cannot-read refusal, for a credential-not-sent 403 inside the wait after a launch', () => {
  const t0 = 5_000_000;
  assert.equal(monitorShows(NOT_SENT, t0, t0 + 1000), 'starting');
  assert.equal(monitorShows(NOT_SENT, t0, t0 + RUN_RECORD_WAIT_MS), 'refusal');
});

test('REQ-188 must-exclude: a real access 403 shows the refusal at once', () => {
  assert.equal(monitorShows({ status: 403, body: null, message: 'User does not have View permission on job 5.' }, 5_000_000, 5_000_001), 'refusal');
});

test('REQ-188 call site: MonitorPage branches on isUnrecordedRefusal and holds the refusal until unrecordedWaitOver', () => {
  const at = MONITOR.indexOf('isUnrecordedRefusal(e)');
  assert.ok(at > 0);
  const block = MONITOR.slice(at, at + 700);
  assert.match(block, /unrecordedWaitOver\(unrecordedSinceRef\.current, Date\.now\(\), recordWaitMsFor\(launchedHere\)\)/);
});
