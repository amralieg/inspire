const test = require('node:test');
const assert = require('node:assert/strict');
const { buildDiagnostics } = require('../lib/buildDiagnostics');

const EMAIL = ['ana.lopez', 'contoso-bank.com'].join('@');
const HOST = `https://${['adb-1234567890123456', '7', `azure${'databricks'}`, 'net'].join('.')}`;
const TABLE = 'prod_cat.sales_core.customer_orders';
const ERROR = `[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column named lifetime_spend cannot be resolved in ${TABLE}`;
const STACK = `Traceback (most recent call last):\n  File "/Users/${EMAIL}/work/impl.py", line 41, in run\n    df = spark.table("${TABLE}") at ${HOST}/sql/1\nAnalysisException: ${ERROR}`;
const latest = { session_id: '42', use_case_id: 'N01-U01', spec_version: 2, based_on_version: 1, status: 'failed', status_message: `Preview run failed: ${ERROR}`, created_by: EMAIL,
  created_at: '2026-11-08T10:00:00.000Z', updated_at: '2026-11-08T10:12:00.000Z', job_id: '770000000000001', implement_run_id: '880000000000002', last_preview_run_id: '990000000000003' };
const steps = [
  { step_id: 'p-0', stage_name: 'Implement Use Cases', step_name: 'go/inspire is working on plan', sub_step_name: 'Completed: n01-u01', status: 'ended_success', message: 'Planned', last_updated: '2026-11-08T10:01:00.000Z',
    result_json: JSON.stringify({ use_case_id: 'N01-U01', phase: 'Plan', spec_version: 2 }) },
  { step_id: 'p-1', stage_name: 'Implement Use Cases', step_name: 'go/inspire is working on preview run', sub_step_name: 'Completed: n01-u01', status: 'ended_error', message: ERROR, last_updated: '2026-11-08T10:12:00.000Z',
    result_json: JSON.stringify({ use_case_id: 'N01-U01', phase: 'Preview run', spec_version: 2, error_code: 'UNRESOLVED_COLUMN', error_class: 'AnalysisException', round: 2, rounds: 3, stack: STACK }) }];
const runs = { ok: true, runs: [{ run_id: 990000000000003, state: 'FAILED', started: '2026-11-08T10:09:30.000Z', duration_s: 150, message: `Task failed on ${TABLE}` }] };
const app = { ok: true, name: 'churn-app', app_state: 'RUNNING', compute_state: 'ACTIVE', deployment_state: 'FAILED', deployed_at: '2026-11-08T10:05:00.000Z', deployment_message: 'deploy failed' };

test('REQ-595e: the report holds step, error class and code, scrubbed stack, versions, states and timings, and no URL, email, path or table name', () => {
  const got = buildDiagnostics({ latest, history: [latest], steps, feed: [], runs, app_status: app }, { host: HOST, useCaseId: 'N01-U01', stamp: { version: '1.5.0', shell: 'abcdef0123456789abcdef' } });
  const text = got.text;
  for (const fact of [
    'Step: ', 'Error class: AnalysisException', 'Error code: UNRESOLVED_COLUMN',
    'App and agent version: 1.5.0', 'App build: abcdef0123456789', 'Build version: v2 (based on v1)', 'Build status: failed',
    'stack: Traceback (most recent call last)', 'File "', 'AnalysisException: [UNRESOLVED_COLUMN',
    'Created: 2026-11-08T10:00:00.000Z', 'Updated: 2026-11-08T10:12:00.000Z', '2026-11-08T10:12:00.000Z | go/inspire is working on preview run',
    'round 2', 'ended_error', 'run 990000000000003: FAILED, started 2026-11-08T10:09:30.000Z', '150s',
    'state RUNNING, compute ACTIVE, deployment FAILED, deployed 2026-11-08T10:05:00.000Z',
  ]) assert.ok(text.includes(fact), `${fact}\n${text}`);
  const everything = `${text}\n${got.issue.title}\n${got.issue.body}`;
  assert.doesNotMatch(everything, /https?:\/\//i);
  assert.doesNotMatch(everything, /databricks\.net|adb-1234567890123456/i);
  assert.doesNotMatch(everything, /ana\.lopez|contoso-bank|@/i);
  assert.doesNotMatch(everything, /\/Users\/|\/work\/|impl\.py/);
  assert.doesNotMatch(everything, /prod_cat|sales_core|customer_orders/);
  assert.match(got.issue.body, /Build step: .+/);
  assert.match(got.issue.title, /in go\/inspire 1\.5\.0$/);
});
