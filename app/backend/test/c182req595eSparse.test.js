const test = require('node:test');
const assert = require('node:assert/strict');
const { buildDiagnostics } = require('../lib/buildDiagnostics');

const HOST = `https://${['adb-1234567890123456', '7', `azure${'databricks'}`, 'net'].join('.')}`;
const latest = { session_id: '42', use_case_id: 'N01-U01', spec_version: 2, based_on_version: 1, status: 'failed', status_message: 'Preview run failed: [UNRESOLVED_COLUMN.WITH_SUGGESTION] A column named lifetime_spend cannot be resolved',
  created_at: '2026-11-08T10:00:00.000Z', updated_at: '2026-11-08T10:12:00.000Z', job_id: '770000000000001', implement_run_id: '880000000000002', last_preview_run_id: '990000000000003' };
const runs = { ok: true, runs: [{ run_id: 990000000000003, state: 'FAILED', started: '2026-11-08T10:09:30.000Z', duration_s: 150, message: 'Task failed' }] };
const app = { ok: true, name: 'churn-app', app_state: 'RUNNING', compute_state: 'ACTIVE', deployment_state: 'FAILED', deployed_at: '2026-11-08T10:05:00.000Z', deployment_message: 'deploy failed' };
const opts = { host: HOST, useCaseId: 'N01-U01', stamp: { version: '1.5.0', shell: 'abcdef0123456789abcdef' } };

test('REQ-595e: a failure with no steps and an empty feed still gives a full report, never an empty one', () => {
  const got = buildDiagnostics({ latest, history: [latest], steps: [], feed: [], runs, app_status: app }, opts);
  for (const fact of ['Build status: failed', 'UNRESOLVED_COLUMN', 'Build version: v2 (based on v1)', 'App and agent version: 1.5.0', 'App build: abcdef0123456789',
    'Created: 2026-11-08T10:00:00.000Z', 'Updated: 2026-11-08T10:12:00.000Z', 'run 990000000000003: FAILED, started 2026-11-08T10:09:30.000Z', '150s',
    'state RUNNING, compute ACTIVE, deployment FAILED']) assert.ok(got.text.includes(fact), `${fact}\n${got.text}`);
  assert.doesNotMatch(got.text, /https?:\/\/|databricks\.net/i);
  assert.ok(got.issue.title && got.issue.body.length > 200, got.issue.body);
});

test('REQ-595e: missing steps, feed, runs and app status together still name the status and the message', () => {
  const got = buildDiagnostics({ latest, history: [latest] }, opts);
  assert.ok(got.text.includes('Build status: failed') && got.text.includes('UNRESOLVED_COLUMN'), got.text);
});

test('REQ-595e: a failed step with no build row yet still puts its error in the report', () => {
  const failedStep = { step_id: 'p-1', stage_name: 'Implement Use Cases', step_name: 'go/inspire is working on preview run', status: 'ended_error', message: 'The preview run stopped: boom happened', last_updated: '2026-11-08T10:12:00.000Z' };
  const got = buildDiagnostics({ latest: null, history: [], steps: [failedStep], feed: [] }, opts);
  assert.match(got.text, /^Error: The preview run stopped: boom happened$/m, got.text);
});
