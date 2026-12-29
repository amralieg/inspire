const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeApp, listen } = require('./support/implementApp');

const OWNER = ['owner', 'example.com'].join('@');
const SP = { userName: 'app-sp', displayName: 'app inspire-ai', applicationId: 'app-sp' };
const BUILDER = 'b1d2e3f4-0000-4000-8000-00000000b11d';
const DB = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42' };
const SPEC = { use_case_id: 'N01-U01', use_case_name: 'Predict churn', config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out', widgets: { act_now_share: '0.05' } }, outputs: { dashboard: true } };
const USE_CASE = { id: 'N01-U01', use_case: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders, main.s.returns' };

async function submit(overrides) {
  process.env.INSPIRE_BUILDER_SP_ID = BUILDER;
  const made = makeApp({ me: SP, appMe: SP, tokenKind: 'app', useCase: USE_CASE, forwardedToken: 'person-tok', ...overrides });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/submit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...DB, spec: SPEC }) });
    return { made, status: resp.status, data: await resp.json() };
  } finally {
    delete process.env.INSPIRE_BUILDER_SP_ID;
    await srv.close();
  }
}

test('REQ-593d: the person grants the builder SELECT on the tables they can, the one they cannot is returned with its owner as waiting for access, and no job starts', async () => {
  const got = await submit({ sqlErrors: { 'GRANT SELECT ON TABLE main.s.returns': 'PERMISSION_DENIED: only the owner may grant' }, tableOwners: [{ table_name: 'returns', table_owner: OWNER }] });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  const grants = got.made.sqlCalls.filter((c) => /^GRANT SELECT ON TABLE/.test(c.sql));
  assert.deepEqual(grants.map((c) => [c.sql, c.token]).sort(), [
    [`GRANT SELECT ON TABLE main.s.orders TO \`${BUILDER}\``, 'person-tok'],
    [`GRANT SELECT ON TABLE main.s.returns TO \`${BUILDER}\``, 'person-tok']]);
  assert.equal(got.data.waiting_for_access, true);
  assert.equal(got.data.status, 'waiting for access');
  assert.deepEqual(got.data.tables.map((t) => t.table), ['main.s.returns']);
  assert.ok('owner' in got.data.tables[0]);
  assert.equal(got.made.jobs.length, 0);
});

test('REQ-593d: the installer creates the one builder service principal and writes its id into the App env that the build reads', () => {
  const setup = fs.readFileSync(path.join(__dirname, '..', '..', 'installer', 'inspire_setup.py'), 'utf8');
  assert.match(setup, /BUILDER_SP_NAME = "Inspire builder"/);
  assert.match(setup, /release_env\["INSPIRE_BUILDER_SP_ID"\] = builder_app_id/);
  const routes = fs.readFileSync(path.join(__dirname, '..', 'implementRoutes.js'), 'utf8');
  assert.match(routes, /String\(process\.env\.INSPIRE_BUILDER_SP_ID \|\| ''\)\.trim\(\)/);
});
