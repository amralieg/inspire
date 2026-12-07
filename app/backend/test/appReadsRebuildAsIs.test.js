// REQ-456/461 (FX-52, RC5-BLD-04): Rebuild as is skips the "nothing changed" refusal; a source Inspire cannot share only warns, never refuses.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const APP_TOKEN = 'tok';
const READS_ONLY = [
  { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: 'inspire-sp' },
  { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'inspire-sp' },
  { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'inspire-sp' },
  { level: 'table', privilege: 'SELECT', principal: 'inspire-sp', mine: 'true', me: 'inspire-sp' },
  { level: 'catalog', privilege: 'USE CATALOG', principal: 'inspire-sp', mine: 'true', me: 'inspire-sp' },
  { level: 'schema', privilege: 'USE SCHEMA', principal: 'inspire-sp', mine: 'true', me: 'inspire-sp' },
  { level: 'table', privilege: 'MODIFY', principal: 'inspire-sp', mine: 'true', me: 'inspire-sp' },
];
const SPEC = {
  use_case_id: 'N01-U01', use_case_name: 'Assess water assets',
  config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' },
  outputs: { dashboard: true, genie_space: true, alert: false, app: true, app_name: 'riverside-assets', app_access: 'sp' },
};

test('submit with rebuild_as_is is not refused for a source go/inspire cannot share: the build starts and the warning names the gap', async () => {
  const made = makeApp({
    useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' },
    me: { applicationId: 'app-sp-2', displayName: 'riverside-assets' },
    tokenKind: 'app', forwardedToken: 'person-tok', history: [], columns: [],
    statements: { 'system.information_schema.catalogs': (_s, _p, token) => ({ rows: token === APP_TOKEN ? READS_ONLY : [] }) },
  });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/submit`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', spec: SPEC, rebuild_as_is: true }) });
    const data = await resp.json();
    assert.equal(resp.status, 200, JSON.stringify(data));
    assert.equal(made.jobs.length, 1);
    assert.ok((data.warnings || []).some((w) => /^go\/inspire cannot share main\.s\.orders/.test(w) && /Grant access with my permissions/.test(w)), JSON.stringify(data.warnings));
  } finally {
    await srv.close();
  }
});
