// REQ-456/461 (FX-52, W18a D52): a source Inspire cannot share with the new App blocks the build before it starts.
// The plan carries blocking:true and the exact GRANT for the data owner; submit refuses with 403 and the same GRANT, and starts no job.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const APP_TOKEN = 'tok';
const READS_ONLY = [
  { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: 'inspire-sp' },
  { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'inspire-sp' },
  { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'inspire-sp' },
  { level: 'table', privilege: 'SELECT', principal: 'inspire-sp', mine: 'true', me: 'inspire-sp' },
];
const MANAGES = [
  { level: 'catalog', privilege: 'OWNER', principal: 'inspire-sp', mine: 'true', me: 'inspire-sp' },
  { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'inspire-sp' },
  { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'inspire-sp' },
];
const SPEC = {
  use_case_id: 'N01-U01', use_case_name: 'Assess water assets',
  config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' },
  outputs: { dashboard: true, genie_space: true, alert: false, app: true, app_name: 'riverside-assets', app_access: 'sp' },
};

async function withInspireRows(rows, run) {
  const made = makeApp({
    useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' },
    me: { applicationId: 'app-sp-2', displayName: 'riverside-assets' },
    tokenKind: 'app',
    forwardedToken: 'person-tok',
    history: [],
    columns: [],
    statements: { 'system.information_schema.catalogs': (_s, _p, token) => ({ rows: token === APP_TOKEN ? rows : [] }) },
  });
  const srv = await listen(made.app);
  try {
    await run(srv.url, made);
  } finally {
    await srv.close();
  }
}
const post = async (base, route) => {
  const resp = await fetch(base + route, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', spec: SPEC }) });
  return { status: resp.status, data: await resp.json() };
};

test('RC5-BLD-04: the plan for a source go/inspire cannot share only warns: no blocking flag, no GRANT box; the warning text is unchanged', async () => {
  await withInspireRows(READS_ONLY, async (url) => {
    const got = await post(url, '/api/inspire/implement/plan');
    assert.equal(got.status, 200, JSON.stringify(got.data));
    const reads = got.data.summary.app_reads;
    assert.equal(reads.blocking, undefined);
    assert.equal(reads.grant, undefined);
    assert.deepEqual(reads.tables, [{ table: 'main.s.orders', owner: 'admins and data-eng' }]);
    assert.ok(got.data.warnings.some((w) => w.startsWith('go/inspire cannot share main.s.orders (owned by admins and data-eng)')));
  });
});

test('RC5-BLD-04: submit is never refused for a source go/inspire cannot share (the Build page offers the grant after)', async () => {
  await withInspireRows(READS_ONLY, async (url) => {
    const got = await post(url, '/api/inspire/implement/submit');
    assert.doesNotMatch(JSON.stringify(got.data), /cannot share|new App's service principal/, 'the App read gap never refuses the build');
    assert.equal(got.data.request, undefined);
  });
  await withInspireRows(MANAGES, async (url, made) => {
    const plan = await post(url, '/api/inspire/implement/plan');
    assert.equal('app_reads' in plan.data.summary, false);
    const got = await post(url, '/api/inspire/implement/submit');
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.equal(made.jobs.length, 1);
  });
});

// REQ-669: a built-in sample the App cannot read but the person can is copied by the build itself, into the schema the build writes to.
test('REQ-669: submit copies the picked sample as the person into the result schema, grants the App on the copy and builds on the copy', async () => {
  const SAMPLE = 'samples.bakehouse.sales';
  const denied = `[INSUFFICIENT_PERMISSIONS] Insufficient privileges: User does not have SELECT on Table '${SAMPLE}'.`;
  const made = makeApp({
    useCase: { id: 'N01-U01', use_case: 'Assess sales', primary_table: SAMPLE, tables_involved: SAMPLE },
    me: { applicationId: 'app-sp-2', displayName: 'riverside-assets' }, appMe: { applicationId: 'app-sp-2', displayName: 'riverside-assets' },
    tokenKind: 'app', forwardedToken: 'person-tok', history: [], columns: [],
    sqlDeniedFor: { [APP_TOKEN]: { '`samples`.`bakehouse`.`sales`': denied } },
  });
  const srv = await listen(made.app);
  try {
    const got = await post(srv.url, '/api/inspire/implement/submit');
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.equal(made.jobs.length, 1);
    const copy = made.sqlCalls.find((c) => /CREATE TABLE IF NOT EXISTS `main`\.`inspire`\.`bakehouse__sales` AS SELECT \* FROM `samples`\.`bakehouse`\.`sales`/.test(c.sql));
    assert.ok(copy, 'the copy step runs into the schema the build writes to');
    assert.equal(copy.token, 'person-tok', 'the person reads samples, so the person copies');
    assert.ok(made.sqlCalls.some((c) => c.sql === 'GRANT SELECT ON TABLE `main`.`inspire`.`bakehouse__sales` TO `app-sp-2`'), 'the App is granted on the copy');
    assert.ok(made.sqlCalls.some((c) => c.token === APP_TOKEN && c.sql.includes('`main`.`inspire`.`bakehouse__sales` LIMIT 0')), 'sources point at the copy');
  } finally {
    await srv.close();
  }
});
