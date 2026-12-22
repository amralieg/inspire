// REQ-267: the Build page's Check (POST /api/inspire/implement/app-reads) answers 200 and never a 500 for a person who cannot read the App's
// tracking table, because the build record is read as the App. PLANT=1 swaps the App token for the person token in that read.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const PLANTED = process.env.PLANT === '1';
if (PLANTED) {
  const real = path.resolve(__dirname, '..', 'implementRoutes.js');
  require('./support/plantedRoutes').plant(real, 'await loadHistory(req.dbHost, await appTokenOf(req), warehouseId, catalog, schema, sid, useCaseId)',
    'await loadHistory(req.dbHost, req.dbToken, warehouseId, catalog, schema, sid, useCaseId)');
}
const { makeApp, listen } = require('./support/implementApp');
const { plantedRunFails } = require('./support/plantedRoutes');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01';
const APP_TOKEN = 'tok';
const PERSON_TOKEN = 'person-tok';
const DENIED = "[INSUFFICIENT_PERMISSIONS] Insufficient privileges:\nPrincipal 'analyst@example.com' does not have SELECT on Table 'main.inspire.__inspire_implement'. SQLSTATE: 42501";
const BUILT = {
  session_id: 42, use_case_id: 'N01-U01', spec_version: 3, status: 'ready_with_warnings', app_name: 'riverside-assets',
  spec_json: JSON.stringify({ use_case_id: 'N01-U01', config: { warehouse_id: 'wh1', result_table: 'main.inspire.out' }, outputs: { app: true } }),
  asset_status: JSON.stringify({ app: { state: 'ready', spec_version: 3 }, notebook: { state: 'ready', spec_version: 3 } }),
};

test('REQ-267: Check answers 200 for a person who cannot read the tracking table, reading the build record as the App', async () => {
  const overrides = {
    useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' },
    me: { applicationId: 'app-sp-2', displayName: 'riverside-assets' }, builtAppSp: 'app-sp-2', tokenKind: 'person', forwardedToken: PERSON_TOKEN,
    dbToken: PERSON_TOKEN, appToken: APP_TOKEN, history: [BUILT], statements: {},
    sqlDeniedFor: { [PERSON_TOKEN]: { __inspire_implement: DENIED } },
  };
  const made = makeApp(overrides);
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/app-reads?${Q}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'check' }) });
    const data = await resp.json();
    assert.equal(resp.status, 200, JSON.stringify(data));
    const record = made.sqlCalls.filter((c) => c.sql.includes('__inspire_implement'));
    assert.ok(record.length > 0 && record.every((c) => c.token === APP_TOKEN), 'the build record is read with the App token');
  } finally {
    await srv.close();
  }
});

if (!PLANTED) {
  test('REQ-267 must-fail: the same check against a copy that reads the record as the person is caught', () => {
    const got = plantedRunFails(__filename);
    assert.equal(got.failed, true, 'the planted run must fail');
    assert.match(got.output, /App token|403|200/);
  });
}
