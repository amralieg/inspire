const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01';
const EMAIL = ['ana.lopez', 'contoso-bank.com'].join('@');
const HOST = `https://${['adb-1234567890123456', '7', `azure${'databricks'}`, 'net'].join('.')}`;
const TABLE = 'prod_cat.sales_core.customer_orders';
const HOME = `/Users/${EMAIL}/work`;
const ERROR = `[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column with name \`lifetime_spend\` cannot be resolved in ${TABLE}. See ${HOST}/x and ${HOME}/y.py`;
const spec = { use_case_id: 'N01-U01', use_case_name: 'Predict churn', config: { warehouse_id: 'wh1', result_table: TABLE }, data: { tables: { [TABLE]: TABLE } }, outputs: { dashboard: true } };
const step = (phase, status, at, message, extra = {}) => ({
  step_id: `${phase}-${status}`, stage_name: 'Implement Use Cases', step_name: `go/inspire is working on ${phase.toLowerCase()}`, sub_step_name: 'Completed: n01-u01',
  status, message, last_updated: at, result_json: JSON.stringify({ use_case_id: 'N01-U01', phase, spec_version: 2, ...extra }),
});
const STATE = {
  session: { business_name: 'ContosoBank', discovery_type: 'Deep', inspire_database_name: 'main.inspire' },
  history: [{ session_id: '42', use_case_id: 'N01-U01', spec_version: 2, based_on_version: 1, status: 'failed', change_classes: 'outputs', created_by: EMAIL, spec_json: spec,
    status_message: `Preview run failed: ${ERROR}`, job_id: '770000000000001', implement_run_id: '880000000000002', last_preview_run_id: '990000000000003',
    created_at: '2026-11-08T10:00:00.000Z', updated_at: '2026-11-08T10:12:00.000Z',
    asset_status: JSON.stringify({ dashboard: { state: 'failed', spec_version: 2, reason: 'x' } }) }],
  steps: [
    step('Plan', 'ended_success', '2026-11-08T10:01:00.000Z', 'Planned'),
    step('Preview run', 'ended_error', '2026-11-08T10:12:00.000Z', ERROR, { error_code: 'UNRESOLVED_COLUMN', error_class: 'AnalysisException', round: 2, rounds: 3 }),
  ],
  liveLog: '2026-11-08 10:11:00 - DatabricksInspire - INFO - [IMPLEMENT N01-U01] [120s] job run 990000000000003: TERMINATED / FAILED\n',
  runs: { runs: [{ run_id: 990000000000003, start_time: Date.parse('2026-11-08T10:09:30Z'), run_duration: 150000, state: { result_state: 'FAILED', state_message: `Task failed on ${TABLE}` }, trigger: 'ONE_TIME' }] },
  buildStamp: { version: '1.5.0', shell: 'abcdef0123456789abcdef' },
};


const D = require('../lib/buildDiagnostics');
const FACTS = ['Step: ', 'Error class: AnalysisException', 'UNRESOLVED_COLUMN.WITH_SUGGESTION', 'round 2', 'Build status: failed'];

async function checkReport() {
  const srv = await listen(makeApp(STATE).app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/diagnostics?${Q}`);
    assert.equal(resp.status, 200);
    const { text } = await resp.json();
    for (const fact of FACTS) assert.ok(text.includes(fact), `the report says ${fact}`);
    assert.doesNotMatch(text, /https?:\/\//i, 'no URL');
    for (const leak of [EMAIL, HOST.slice(8), 'customer_orders']) assert.ok(!text.includes(leak), `no ${leak}`);
  } finally { await srv.close(); }
}

test('REQ-595e must-keep: the real failure report names its details and leaks nothing', async () => { await checkReport(); });

test('REQ-595e must-fail: a planted report that is empty, or that leaks the raw error, is caught', async (t) => {
  const real = D.buildDiagnostics;
  t.after(() => { D.buildDiagnostics = real; });
  D.buildDiagnostics = async () => ({ text: '' });
  await assert.rejects(checkReport, /the report says/);
  D.buildDiagnostics = async () => ({ text: `Step: x\nError class: AnalysisException\nUNRESOLVED_COLUMN.WITH_SUGGESTION round 2 Build status: failed ${ERROR} ${EMAIL}` });
  await assert.rejects(checkReport, /no URL|no /);
});
