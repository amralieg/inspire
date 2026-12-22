// REQ-261 (PRESENT proof, c139h04): the build diagnostics leak nothing private, too few rows blocks Build with one sentence, a refused source is a refusal verdict.
// Each invariant runs on a planted broken stub (must fail) and on the real code (must keep).
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');
const { tooFewRowsText, accessVerdictOf } = require('../../frontend/src/lib/implementWizard.js');

const EMAIL = ['ana.lopez', 'example-corp.com'].join('@');
const TABLE = 'prod_cat.sales_core.customer_orders';
const PRIVATE = [EMAIL, 'prod_cat', 'sales_core', 'customer_orders', 'lifetime_spend', 'Riyadh'];
const ERROR = `[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column with name \`lifetime_spend\` cannot be resolved in ${TABLE}. SQL: SELECT x FROM ${TABLE} WHERE region = 'Riyadh' -- by ${EMAIL}`;
const leaks = (text) => PRIVATE.filter((s) => text.toLowerCase().includes(s.toLowerCase()));
const spec = { use_case_id: 'N01-U01', use_case_name: 'Predict churn', config: { warehouse_id: 'wh1', result_table: TABLE }, data: { tables: { [TABLE]: TABLE } }, outputs: {} };
const STATE = {
  session: { business_name: 'Example', discovery_type: 'Deep', inspire_database_name: 'main.inspire' },
  history: [{ session_id: '42', use_case_id: 'N01-U01', spec_version: 1, status: 'failed', change_classes: 'outputs', created_by: EMAIL, spec_json: spec, status_message: `Preview run failed: ${ERROR}`,
    created_at: '2026-11-08T10:00:00.000Z', updated_at: '2026-11-08T10:12:00.000Z' }],
  steps: [{ step_id: 'p-1', stage_name: 'Implement Use Cases', step_name: 'preview run', sub_step_name: 'Completed: n01-u01', status: 'ended_error', message: ERROR,
    last_updated: '2026-11-08T10:12:00.000Z', result_json: JSON.stringify({ use_case_id: 'N01-U01', phase: 'Preview run', spec_version: 1, error: ERROR }) }],
  liveLog: '', runs: { runs: [] }, appExists: false, buildStamp: { version: '1.5.0', shell: 'abcdef0123456789abcdef' },
};

test('REQ-261 must-fail: an unredacted diagnostics text is caught by the leak check', () => {
  assert.ok(leaks(`Build status: failed\n${ERROR}`).length >= 4);
});

test('REQ-261 must-keep: the real diagnostics endpoint leaks nothing from a failed build', async () => {
  const srv = await listen(makeApp(STATE).app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/diagnostics?inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01`);
    const data = await resp.json();
    assert.equal(resp.status, 200, JSON.stringify(data));
    assert.deepEqual(leaks(data.text), [], data.text);
    assert.ok(data.text.includes('Build status: failed'));
  } finally { await srv.close(); }
});

const tooFewInvariant = (fn) => { assert.match(fn({ row_count: 12, minimum_rows: 30 }), /12 rows.*30.*Build is blocked/); assert.equal(fn({ row_count: 30, minimum_rows: 30 }), ''); };
test('REQ-261 too few rows: a stub that never blocks fails, the real sentence passes', () => {
  assert.throws(() => tooFewInvariant(() => ''));
  tooFewInvariant(tooFewRowsText);
});

const refusalInvariant = (fn) => assert.equal(fn({ preflight: { checks: { sources: { ok: false } } }, unread: null }), 'refused');
test('REQ-261 refused source: a stub verdict that never refuses fails, the real verdict passes', () => {
  assert.throws(() => refusalInvariant(() => 'ok'));
  refusalInvariant(accessVerdictOf);
});
