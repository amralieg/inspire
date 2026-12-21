// REQ-261: three behaviours the full backend suite once failed on, each through its real code path:
// (1) the build diagnostics file leaks no private text, (2) a too-few-rows scope blocks Build with one plain sentence, (3) a refused source check shows no build button.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeApp, listen } = require('./support/implementApp');
const { tooFewRowsText, accessVerdictOf } = require('../../frontend/src/lib/implementWizard.js');

const EMAIL = ['ana.lopez', 'contoso-bank.com'].join('@');
const HOST = `https://${['adb-1234567890123456', '7', `azure${'databricks'}`, 'net'].join('.')}`;
const TABLE = 'prod_cat.sales_core.customer_orders';
const PAT = `dapi${'0123456789abcdef'.repeat(2)}`;
const PRIVATE = [EMAIL, 'ana.lopez', HOST.slice(8, 28), PAT, 'prod_cat', 'sales_core', 'customer_orders', 'lifetime_spend', 'Riyadh', '4821.75'];
const ERROR = `[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column with name \`lifetime_spend\` cannot be resolved in ${TABLE}. SQL: SELECT x FROM ${TABLE} WHERE region = 'Riyadh' AND amount > 4821.75 -- by ${EMAIL} on ${HOST}/editor token=${PAT}`;
const spec = { use_case_id: 'N01-U01', use_case_name: 'Predict churn', config: { warehouse_id: 'wh1', result_table: TABLE }, data: { tables: { [TABLE]: TABLE } }, outputs: {} };
const STATE = {
  session: { business_name: 'Contoso', discovery_type: 'Deep', inspire_database_name: 'main.inspire' },
  history: [{ session_id: '42', use_case_id: 'N01-U01', spec_version: 1, status: 'failed', change_classes: 'outputs', created_by: EMAIL, spec_json: spec, status_message: `Preview run failed: ${ERROR}`,
    created_at: '2026-11-08T10:00:00.000Z', updated_at: '2026-11-08T10:12:00.000Z' }],
  steps: [{ step_id: 'p-1', stage_name: 'Implement Use Cases', step_name: 'go/inspire is working on preview run', sub_step_name: 'Completed: n01-u01', status: 'ended_error', message: ERROR,
    last_updated: '2026-11-08T10:12:00.000Z', result_json: JSON.stringify({ use_case_id: 'N01-U01', phase: 'Preview run', spec_version: 1, error: `value "Riyadh" in ${HOST}` }) }],
  liveLog: '', runs: { runs: [] }, appExists: false, buildStamp: { version: '1.5.0', shell: 'abcdef0123456789abcdef' },
};

test('REQ-261: the build diagnostics file holds no email, host, token, table, column or sample value from a failed build', async () => {
  const made = makeApp(STATE);
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/diagnostics?inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01`);
    const data = await resp.json();
    assert.equal(resp.status, 200, JSON.stringify(data));
    const left = PRIVATE.filter((s) => data.text.toLowerCase().includes(s.toLowerCase()));
    assert.deepEqual(left, [], data.text);
    assert.ok(data.text.includes('Build status: failed'), data.text);
  } finally { await srv.close(); }
});

test('REQ-261: a scope with fewer rows than the analysis minimum gets one plain sentence that blocks Build', () => {
  assert.equal(tooFewRowsText({ row_count: 12, minimum_rows: 30 }),
    'The data cannot meet the minimum this use case needs: it has 12 rows, and at least 30 are needed. Build is blocked. To go on, use a source with more rows.');
  assert.equal(tooFewRowsText({ row_count: 30, minimum_rows: 30 }), '');
});

test('REQ-261: a refused source check replaces the build button with a plain reason, in the wizard source', () => {
  const wizard = fs.readFileSync(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'pages', 'ImplementWizard.jsx'), 'utf8');
  const footer = wizard.slice(wizard.indexOf("{stepId !== 'notebook' && !lastStep ? ("), wizard.indexOf('</footer>', wizard.indexOf("{stepId !== 'notebook' && !lastStep ? (")));
  assert.match(footer, /sourceAccessRefused \? \(\s*<SourceRefusal/, 'a refusal replaces the build button');
  assert.equal(accessVerdictOf({ preflight: { checks: { sources: { ok: false } } }, unread: null }), 'refused');
});
