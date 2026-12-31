const test = require('node:test');
const assert = require('node:assert/strict');
const { buildDiagnostics } = require('../lib/buildDiagnostics');

const ERROR = '[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column named lifetime_spend cannot be resolved';
const latest = { session_id: '42', use_case_id: 'N01-U01', spec_version: 2, based_on_version: 1, status: 'failed', status_message: `Preview run failed: ${ERROR}`, created_at: '2026-11-08T10:00:00.000Z', updated_at: '2026-11-08T10:12:00.000Z' };
const steps = [{ step_id: 'p-1', stage_name: 'Implement Use Cases', step_name: 'go/inspire is working on preview run', sub_step_name: 'Completed: n01-u01', status: 'ended_error', message: ERROR, last_updated: '2026-11-08T10:12:00.000Z',
  result_json: JSON.stringify({ use_case_id: 'N01-U01', phase: 'Preview run', spec_version: 2, error_code: 'UNRESOLVED_COLUMN', error_class: 'AnalysisException' }) }];

test('REQ-595e: a failed build report keeps the error class and message code instead of replacing them', () => {
  const got = buildDiagnostics({ latest, history: [latest], steps, feed: [], runs: null, app_status: null }, { host: 'https://x.example.com', useCaseId: 'N01-U01', stamp: { version: '1.5.0' } });
  const text = got.text || got;
  assert.ok(String(text).length > 200, String(text));
  for (const fact of ['AnalysisException', 'UNRESOLVED_COLUMN', 'Build status: failed']) assert.ok(String(text).includes(fact), `${fact}:\n${text}`);
  assert.doesNotMatch(String(text), /https?:\/\//i);
});
