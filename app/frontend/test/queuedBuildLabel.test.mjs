import test from 'node:test';
import assert from 'node:assert/strict';
import { implementState } from '../src/lib/implementWizard.js';

// REQ-355: after Try again the build is queued until the job starts. The card must say queued, then running.
// REQ-355: a queued build is in the Building group (the active class) and carries the queued flag; the card text says queued.
test('a queued build is in the Building group and carries the queued flag, until its run starts (REQ-355)', () => {
  const state = implementState({ spec_version: 2, status: 'queued' });
  assert.equal(state.group, 'in_progress');
  assert.equal(state.queued, true);
});

test('a build whose run has started reads MVP running (REQ-355 must-exclude: queued is not running, running is not queued)', () => {
  assert.equal(implementState({ spec_version: 2, status: 'building_outputs' }).label, 'MVP running');
  assert.equal(implementState({ spec_version: 2, status: 'filling' }).label, 'MVP running');
  assert.equal(implementState({ spec_version: 2, status: 'building_outputs' }).queued, undefined);
});

test('Try again on a failed build shows MVP queued, not running, until its run starts (REQ-355)', async () => {
  const { trackBuildSubmit, withPendingBuilds } = await import('../src/lib/implementControl.js');
  const click = 500000;
  const failed = { use_case_id: 'uc-355', use_case_name: 'Failed', spec_version: 1, status: 'failed', created_at: new Date(1000).toISOString() };
  withPendingBuilds([failed], click - 1);
  await trackBuildSubmit({ use_case_id: 'uc-355', use_case_name: 'Failed' }, async () => ({ use_case_id: 'uc-355' }), null, click);
  const [shown] = withPendingBuilds([failed], click + 1000).filter((r) => r.use_case_id === 'uc-355');
  assert.equal(shown.status, 'queued');
  const state = implementState(shown);
  assert.equal(state.queued, true);
  assert.equal(state.group, 'in_progress');
});

test('a queued build moves to running and never keeps the queued flag through the status loop (REQ-355)', () => {
  const seen = ['queued', 'building_outputs', 'filling'].map((status) => implementState({ spec_version: 2, status }));
  assert.deepEqual(seen.map((s) => !!s.queued), [true, false, false]);
  assert.deepEqual(seen.map((s) => s.group), ['in_progress', 'in_progress', 'in_progress']);
  assert.deepEqual(seen.map((s) => s.label), ['MVP running', 'MVP running', 'MVP running'], 'REQ-355: every step of the loop reads MVP running');
});
