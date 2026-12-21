// REQ-1102: a primary table that does not exist answers 409 "missing or not readable"; one that exists but the App cannot read
// answers 403 "ask the owner for SELECT". The walk must use an existing, unreadable table to see the 403.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const OWNER = ['owner', 'example.com'].join('@');
const APP_TOKEN = 'tok';
const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01';
const ONE = { id: 'N01-U01', use_case: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders', genie_instruction: '' };
const SPEC = { use_case_id: 'N01-U01', use_case_name: 'Predict churn', config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' }, outputs: { dashboard: true } };
const BUILT = { spec_version: 2, status: 'ready', use_case_id: 'N01-U01', job_id: 77, spec_json: JSON.stringify(SPEC), notebook_path: '/W/impl/N01-U01',
  asset_status: JSON.stringify({ notebook: { state: 'ready', spec_version: 1, result_history: 1 } }) };

async function withApp(overrides, run) {
  const made = makeApp({ useCase: ONE, forwardedToken: 'person-token', ...overrides });
  const srv = await listen(made.app);
  try { await run(srv.url, made); } finally { await srv.close(); }
}
async function post(base, path, body) {
  const r = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': OWNER }, body: JSON.stringify(body) });
  return { status: r.status, data: await r.json() };
}

test('REQ-1102 a nonexistent primary table is 409 missing-or-not-readable, an existing unreadable one is 403 ask-the-owner', async () => {
  const lost = '[TABLE_OR_VIEW_NOT_FOUND] The table or view `main`.`s`.`orders` cannot be found. SQLSTATE: 42P01';
  await withApp({ history: [BUILT], probeErrors: { '`main`.`s`.`orders`': lost } }, async (url, made) => {
    const got = await post(url, `/api/inspire/implement/rerun?${Q}`, { overrides: {} });
    assert.equal(got.status, 409);
    assert.match(got.data.error, /source tables are missing or not readable: main\.s\.orders \(the primary table, not found\)/);
    assert.ok(!made.fetches.some((f) => f.path === '/api/2.1/jobs/run-now'));
  });
  const DB = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42' };
  await withApp({ history: [], readableTables: { [APP_TOKEN]: [] } }, async (url, made) => {
    const got = await post(url, '/api/inspire/implement/submit', { ...DB, spec: SPEC });
    assert.equal(got.status, 403, JSON.stringify(got.data));
    assert.deepEqual(got.data.unreadable, ['main.s.orders']);
    assert.match(got.data.error, /ask the owner for SELECT/);
    assert.equal(made.jobs.length, 0);
  });
});
