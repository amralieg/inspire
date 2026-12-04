// RC7W-W6-02 / RC7W-W8-04: the app-reads read check is bounded by the launch deadline and answers { state: "checking" }, never a proxy 502.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01';
const BUILT = {
  session_id: 42, use_case_id: 'N01-U01', spec_version: 3, status: 'ready_with_warnings', app_name: 'riverside-assets',
  spec_json: JSON.stringify({ use_case_id: 'N01-U01', config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' }, outputs: { app: true } }),
  asset_status: JSON.stringify({ app: { state: 'ready', spec_version: 3, unread: { app: 'app-sp-2', tables: [{ table: 'main.s.orders', owner: 'data-eng', grants: ['GRANT SELECT ON TABLE `main`.`s`.`orders` TO `app-sp-2`'] }] } } }),
};

test('app-reads answers within the deadline when the read check hangs', async () => {
  process.env.INSPIRE_LAUNCH_CHECK_MS = '300';
  const made = makeApp({
    useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' },
    me: { applicationId: 'app-sp-2', displayName: 'riverside-assets' },
    builtAppSp: 'app-sp-2', tokenKind: 'app', forwardedToken: 'person-tok', history: [BUILT],
    statements: { 'system.information_schema.catalogs': () => new Promise((done) => setTimeout(() => done({ rows: [] }), 3000)) },
  });
  const srv = await listen(made.app);
  try {
    const started = Date.now();
    const resp = await fetch(`${srv.url}/api/inspire/implement/app-reads?${Q}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'check' }) });
    const data = await resp.json();
    assert.equal(resp.status, 200, JSON.stringify(data));
    assert.ok(Date.now() - started < 1300, 'answered under the deadline + 1 s');
    assert.equal(data.state, 'checking');
  } finally {
    delete process.env.INSPIRE_LAUNCH_CHECK_MS;
    await srv.close();
  }
});
