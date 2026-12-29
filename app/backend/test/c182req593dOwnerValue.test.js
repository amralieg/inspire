const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const OWNER = ['owner', 'example.com'].join('@');
const SP = { userName: 'app-sp', displayName: 'app inspire-ai', applicationId: 'app-sp' };
const BUILDER = 'b1d2e3f4-0000-4000-8000-00000000b11d';
const DB = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42' };
const SPEC = { use_case_id: 'N01-U01', use_case_name: 'Predict churn', config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out', widgets: { act_now_share: '0.05' } }, outputs: {} };
const USE_CASE = { id: 'N01-U01', use_case: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders, main.s.returns' };

test('REQ-593d: the waiting-for-access answer names the table owner the person must ask, and the owner of a table they could grant is not listed', async () => {
  process.env.INSPIRE_BUILDER_SP_ID = BUILDER;
  const made = makeApp({ me: SP, appMe: SP, tokenKind: 'app', useCase: USE_CASE, forwardedToken: 'person-tok',
    sqlErrors: { 'GRANT SELECT ON TABLE main.s.returns': 'PERMISSION_DENIED: only the owner may grant' } });
  made.state.accessBySchema = { s: [
    { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: 'amr@x' },
    { level: 'catalog', privilege: 'USE_CATALOG', principal: 'account users', mine: 'true', me: 'amr@x' },
    { level: 'schema', privilege: 'OWNER', principal: 'schema-owner@example.com', mine: 'false', me: 'amr@x' },
    { level: 'schema', privilege: 'USE_SCHEMA', principal: 'account users', mine: 'false', me: 'amr@x' },
    { level: 'table', privilege: 'OWNER', principal: OWNER, mine: 'false', me: 'amr@x' }] };
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/submit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...DB, spec: SPEC }) });
    const data = await resp.json();
    assert.equal(data.tables.length, 1);
    assert.equal(data.tables[0].table, 'main.s.returns');
    assert.equal(data.tables[0].owner, OWNER);
    assert.equal(made.jobs.length, 0);
  } finally {
    delete process.env.INSPIRE_BUILDER_SP_ID;
    await srv.close();
  }
});
