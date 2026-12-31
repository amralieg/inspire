// REQ-165: the quality-bar count is rendered once, from the data (qualityBarCountText). A stored message can carry its own copy
// of the count in an older wording, which must never reach the screen. Fail-pre: each stored count reaches barMessage/message.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runOutcomeOf, withoutStoredCount } from '../src/lib/runOutcome.js';
import { qualityBarCountText } from '../src/lib/qualityBarWording.js';

const OLD_WORDING = '11 of 20 use cases found meet your Good bar';

test('a stored count in the old "found meet your" wording never reaches the outcome line (must-exclude)', () => {
  const outcome = runOutcomeOf({ quality_bar: { mode: 'Good', found: 20, meets: 11, message: OLD_WORDING } });
  assert.equal(outcome.barMessage, '');
  assert.equal(outcome.message, '');
  assert.equal(outcome.found, 20);
  assert.equal(outcome.meets, 11);
  assert.equal(qualityBarCountText(outcome.found, outcome.meets, outcome.mode), '11 of 20 use cases meet your Good bar');
});

test('a stored run message that carries the count keeps only what it adds', () => {
  const outcome = runOutcomeOf({ run_status: 'warning', run_message: 'Completed: 0 of 6 use cases meet the High quality bar; 2 tables have no rows yet: a, b',
    quality_bar: { mode: 'High', found: 6, meets: 0 } });
  assert.equal(outcome.message, 'Completed: 2 tables have no rows yet: a, b');
  assert.doesNotMatch(outcome.message, /of 6 use cases/);
});

test('the rest of a stored bar message is kept: what was found and the reason', () => {
  const outcome = runOutcomeOf({ quality_bar: { mode: 'High', found: 6, meets: 0,
    message: '0 of 6 use cases meet the High quality bar. Here is what we found, each marked with its reason' } });
  assert.equal(outcome.barMessage, 'Here is what we found, each marked with its reason');
});

test('withoutStoredCount removes every wording of the count and leaves text without a count alone', () => {
  assert.equal(withoutStoredCount('1 of 1 use case meets the Ultra High quality bar'), '');
  assert.equal(withoutStoredCount('3 of 6 use cases meet the quality bar'), '');
  assert.equal(withoutStoredCount('11 of 20 use cases found meet your Good bar'), '');
  assert.equal(withoutStoredCount('2 tables have no rows yet'), '2 tables have no rows yet');
  assert.equal(withoutStoredCount(null), '');
});

// C71-MONITOR-NOUC: Monitor read the run figures once, while the run was live (0 so far), and kept that 0 after the job finished,
// so a finished run with use cases showed "No use cases produced". Fail-pre: figuresKeyOf and liveCountsOf did not exist and the page read once.
import { readFileSync } from 'node:fs';
import { figuresKeyOf, liveCountsOf } from '../src/lib/runOutcome.js';

test('the figures read is repeated when the session finishes, so a stale live 0 never decides the outcome', () => {
  const live = { processing_status: 'running', completed_on: null, completed_percent: 40 };
  const done = { processing_status: 'ready', completed_on: '2026-12-14T05:30:00Z', completed_percent: 100 };
  assert.notEqual(figuresKeyOf(live), figuresKeyOf(done));
  assert.equal(figuresKeyOf(null), '');
  const stale = runOutcomeOf({ domains: [{ use_cases: [{}, {}] }] }, liveCountsOf({ total: 0, meets: 0 }));
  assert.equal(stale.failed, true); // the stale read alone is what produced the wrong message
  const fresh = runOutcomeOf({ domains: [{ use_cases: [{}, {}] }] }, liveCountsOf({ total: 14, meets: 14 }));
  assert.equal(fresh.failed, false);
  assert.equal(fresh.found, 14);
});

test('must-keep: a finished run that really produced none still shows the no-use-cases outcome', () => {
  const none = runOutcomeOf({ domains: [], run_status: 'success' }, liveCountsOf({ total: 0, meets: 0 }));
  assert.deepEqual([none.failed, none.failureKind, none.failureTitle], [true, 'no_use_cases', 'No use cases produced']);
  assert.equal(liveCountsOf({ total: 'x', meets: 1 }), null);
});

test('MonitorPage keys the run-figures read on the session state', () => {
  const page = readFileSync(new URL('../src/pages/MonitorPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /run-figures\?[^\n]*figuresKeyOf\(session\)\)/);
});
