const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');
const { makeApp, listen } = require('./support/implementApp');

const APP_TOKEN = 'tok';
const users = (level, privilege) => ({ level, privilege, principal: 'account users', mine: 'false', me: 'inspire-sp' });
const READS_NO_METADATA = [
  { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: 'inspire-sp' },
  { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'inspire-sp' },
  { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'inspire-sp' },
  users('catalog', 'USE CATALOG'), users('schema', 'USE SCHEMA'), users('table', 'SELECT'),
];
const WITH_METADATA = [...READS_NO_METADATA, users('table', 'READ METADATA')];
const SPEC = {
  use_case_id: 'N01-U01', use_case_name: 'Assess assets',
  config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' },
  outputs: { dashboard: true, genie_space: true, alert: false, app: true, app_name: 'asset-app', app_access: 'sp' },
};

async function plan(rows) {
  const made = makeApp({
    useCase: { id: 'N01-U01', use_case: 'Assess assets', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' },
    me: { applicationId: 'app-sp-2', displayName: 'asset-app' }, tokenKind: 'app', forwardedToken: 'person-tok', history: [], columns: [],
    statements: { 'system.information_schema.catalogs': (_s, _p, token) => ({ rows: token === APP_TOKEN ? rows : [] }) },
  });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/plan`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', spec: SPEC }) });
    return { status: resp.status, data: await resp.json() };
  } finally {
    await srv.close();
  }
}

test('D-1925: the build check needs READ METADATA on a source, the same needs as the card, Check again and Grant', async () => {
  const got = await plan(READS_NO_METADATA);
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.deepEqual((got.data.summary.app_reads || {}).tables, [{ table: 'main.s.orders', owner: 'data-eng' }]);
  const card = I.accessPlan('main.s.orders', READS_NO_METADATA, '', { needs: I.IMPLEMENT_SOURCE_NEEDS }).gaps.map((g) => g.privilege);
  assert.deepEqual(card, ['READ METADATA']);
});

test('D-1925: a source the App can read and whose policies it can read raises no build warning', async () => {
  const got = await plan(WITH_METADATA);
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal('app_reads' in got.data.summary, false, JSON.stringify(got.data.summary));
});
