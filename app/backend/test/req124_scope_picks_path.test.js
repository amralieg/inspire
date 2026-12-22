const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeInspireNotebookJobParams } = require('../lib/inspireJobParams');
const { makeApp, listen } = require('./support/implementApp');

const OWNER = ['owner', 'example.com'].join('@');
const TABLE = 'main.s.orders';
const SCOPE_JSON = JSON.stringify({ [TABLE]: { columns: ['brand_name'], rows: [{ column: 'brand_name', op: '=', values: ['A'] }] } });
const SESSION = { business_name: 'Acme', tables_str: TABLE, schemas_str: '', catalogs: '', json_file_path: '/Volumes/main/inspire/meta/run42.json',
  inspire_database_name: 'main.inspire', generation_path: '/tmp/out', table_scope: SCOPE_JSON };
const DB = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42' };
const USE_CASE = { id: 'N01-U01', use_case: 'Predict churn', primary_table: TABLE, tables_involved: TABLE, genie_instruction: '' };
const SPEC = { use_case_id: 'N01-U01', use_case_name: 'Predict churn', config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' }, outputs: { dashboard: true } };

test('a run whose metadata is a saved file still builds its scoped use case: the check reads the picked tables', async () => {
  const made = makeApp({ useCase: USE_CASE, forwardedToken: 'person-token', forwardedEmail: OWNER, session: SESSION });
  made.state.ucMetadata = SESSION.json_file_path;
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/submit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...DB, spec: SPEC }) });
    assert.equal(resp.status, 200, JSON.stringify(await resp.json()));
  } finally {
    await srv.close();
  }
  assert.equal(made.jobs.length, 1);
  assert.equal(made.jobs[0].scopePicks, TABLE, 'the picks, not the metadata file path');
  const job = sanitizeInspireNotebookJobParams({ ...made.jobs[0].params, '00_business_name': 'Acme' }, { scopePicks: made.jobs[0].scopePicks });
  assert.ok(JSON.parse(job['17_table_scope'])[TABLE], 'the job carries the scope');
  assert.throws(() => sanitizeInspireNotebookJobParams({ ...made.jobs[0].params, '00_business_name': 'Acme' }, { scopePicks: 'main.other' }), /not picked under Unity Catalog Metadata/);
});
