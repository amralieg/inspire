const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');
const { makeApp, listen } = require('./support/implementApp');

const OWNER = ['owner', 'example.com'].join('@');
const PERSON = ['pat.lee', 'example.com'].join('@');
const SP = { userName: '5d1e7c3a-9b2f-4e6a-8c4d-1f2e3a4b5c6d', displayName: 'app-q7k2m9 inspire-ai', applicationId: '5d1e7c3a-9b2f-4e6a-8c4d-1f2e3a4b5c6d' };
const DB = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42' };
const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01';
const NOT_KNOWN = 'go/inspire could not tell who you are, so it cannot check that you own this MVP';
const BASE = {
  use_case_id: 'N01-U01',
  use_case_name: 'Predict churn',
  config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out', widgets: { act_now_share: '0.05' } },
  outputs: { dashboard: true },
};
const MODEL = [{ name: 'act_now_share', label: 'Act now share', group: 'flagging', kind: 'percent', low: 0, high: 1, allowed: '0 to 1', source: 'widget',
  default: '0.05', reason: "Inspire's default", applies: 'run' }];
const WIDGETS = [{ name: 'act_now_share', type: 'text', default: '0.05', allowed: '0 to 1' }];

const builtRow = (createdBy, extra = {}) => ({
  session_id: '42', use_case_id: 'N01-U01', spec_version: 1, status: 'ready', created_by: createdBy, updated_at: '2026-10-21T04:00:00Z',
  spec_json: JSON.stringify(I.validateImplementSpec(I.withInspireUrl(BASE, 'https://inspire.example.com')).spec), notebook_path: '/W/impl/N01-U01', job_id: '77', dashboard_id: 'd1',
  genie_widgets: JSON.stringify(WIDGETS),
  asset_status: JSON.stringify({ dashboard: { state: 'ready', spec_version: 1 }, notebook: { state: 'ready', spec_version: 1, result_history: 1 }, settings: MODEL }),
  ...extra,
});

async function withApp(overrides, run) {
  // The App's own token answers as the App's service principal (SP), the same record the person-less wizard names.
  const made = makeApp({ me: SP, appMe: SP, tokenKind: 'app', ...overrides });
  const srv = await listen(made.app);
  try {
    await run(srv.url, made);
  } finally {
    await srv.close();
  }
}

async function call(base, url, { method = 'GET', body, headers = {} } = {}) {
  const resp = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined });
  return { status: resp.status, data: await resp.json() };
}

const insertedBy = (made) => made.sqlCalls.filter((c) => String(c.sql).includes('INSERT INTO') && (c.parameters || []).some((p) => p.name === 'spec'))
  .map((c) => c.parameters.find((p) => p.name === 'by').value);
const settingsEdit = { ...BASE, based_on_version: 1, config: { ...BASE.config, widgets: { act_now_share: '0.1' } } };

test('on an App that runs as its service principal, the wizard and the spec row name the person the forwarded headers name, also by preferred user name alone', async () => {
  await withApp({}, async (url, made) => {
    const headers = { 'x-forwarded-preferred-username': PERSON };
    const context = await call(url, `/api/inspire/implement/context?${Q}`, { headers });
    assert.deepEqual(context.data.me, { username: PERSON, display_name: PERSON, source: 'forwarded_headers' });
    const got = await call(url, '/api/inspire/implement/submit', { method: 'POST', headers, body: { ...DB, spec: BASE } });
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.deepEqual(insertedBy(made), [PERSON]);
  });
});

test('on an App that runs as its service principal with no forwarded person, the wizard names nobody and no version is recorded as the service principal\u2019s', async () => {
  await withApp({}, async (url, made) => {
    const context = await call(url, `/api/inspire/implement/context?${Q}`);
    assert.deepEqual(context.data.me, { username: '', display_name: '', source: 'service_principal', service_principal: SP.displayName });
    const got = await call(url, '/api/inspire/implement/submit', { method: 'POST', body: { ...DB, spec: BASE } });
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.deepEqual(insertedBy(made), [''], 'the version names nobody as its asker, so no later owners check can match the service principal');
  });
});

test('an owners-only change refuses when only the service principal is known, even on a version an older build recorded as the service principal\u2019s', async () => {
  await withApp({ history: [builtRow(SP.userName)] }, async (url, made) => {
    const plan = await call(url, '/api/inspire/implement/plan', { method: 'POST', body: { ...DB, spec: settingsEdit } });
    assert.deepEqual([plan.status, plan.data.error], [403, NOT_KNOWN]);
    const submit = await call(url, '/api/inspire/implement/submit', { method: 'POST', body: { ...DB, spec: settingsEdit } });
    assert.deepEqual([submit.status, submit.data.error], [403, NOT_KNOWN]);
    assert.deepEqual([insertedBy(made), made.jobs.length], [[], 0]);
  });
  await withApp({ history: [builtRow(OWNER)] }, async (url) => {
    const owner = await call(url, '/api/inspire/implement/plan', { method: 'POST', headers: { 'x-forwarded-preferred-username': OWNER }, body: { ...DB, spec: settingsEdit } });
    assert.equal(owner.status, 200, JSON.stringify(owner.data));
    assert.deepEqual(owner.data.summary.classes, ['settings']);
  });
});


test('the permission checks still name the identity that ran them, the service principal, and never the person', async () => {
  await withApp({ accessError: 'PERMISSION_DENIED: You do not have CAN_USE on warehouse wh1' }, async (url) => {
    const got = await call(url, `/api/inspire/implement/preflight?${Q}&result_table=main.inspire.churn_out`, { headers: { 'x-forwarded-email': PERSON } });
    // The preflight names the App's service principal by its display name (the same name the wizard shows), never the person.
    assert.equal(got.data.identity, SP.displayName);
  });
});

test('the submit refuses with 409 and the same plain sentence as the preflight when the App cannot read a source policy, so a doomed build never starts', async () => {
  const useCase = { id: 'N01-U01', use_case: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' };
  await withApp({ abacUnreadable: true, useCase, forwardedToken: 'person-tok' }, async (url, made) => {
    const context = await call(url, `/api/inspire/implement/context?${Q}`);
    assert.ok(context.data.app_unreadable, 'the context names the unreadable source');
    const got = await call(url, '/api/inspire/implement/submit', { method: 'POST', body: { ...DB, spec: BASE } });
    assert.equal(got.status, 409, JSON.stringify(got.data));
    assert.equal(got.data.error, context.data.app_unreadable.text, 'the same message as the context refusal');
    assert.deepEqual(insertedBy(made), [], 'no build row is written');
  });
});

// REQ-593 L7c: the build runs as the one Inspire builder service principal, once the person has granted it SELECT on the use case tables.
const BUILDER = 'b1d2e3f4-0000-4000-8000-00000000b11d';
const BUILD_USE_CASE = { id: 'N01-U01', use_case: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' };
const withBuilder = async (overrides, run) => {
  process.env.INSPIRE_BUILDER_SP_ID = BUILDER;
  try {
    await withApp({ useCase: BUILD_USE_CASE, forwardedToken: 'person-tok', ...overrides }, run);
  } finally {
    delete process.env.INSPIRE_BUILDER_SP_ID;
  }
};

test('a build grants the builder SELECT on each use case table with the person’s own token, then runs the job as the builder', async () => {
  await withBuilder({}, async (url, made) => {
    const got = await call(url, '/api/inspire/implement/submit', { method: 'POST', body: { ...DB, spec: BASE } });
    assert.equal(got.status, 200, JSON.stringify(got.data));
    const grants = made.sqlCalls.filter((c) => /^GRANT SELECT ON TABLE/.test(c.sql));
    assert.deepEqual(grants.map((c) => [c.sql, c.token]), [[`GRANT SELECT ON TABLE main.s.orders TO \`${BUILDER}\``, 'person-tok']]);
    assert.deepEqual(made.jobs.map((j) => j.runAs), [BUILDER]);
  });
});

test('REQ-479: the person holds the grant right and the App service principal does not: Build grants with the person token, gives no permission message, and does not wait', async () => {
  await withBuilder({ sqlDeniedFor: { tok: { 'GRANT ': 'PERMISSION_DENIED: the App service principal does not manage this table' } } }, async (url, made) => {
    const got = await call(url, '/api/inspire/implement/submit', { method: 'POST', body: { ...DB, spec: BASE } });
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.notEqual(got.data.waiting_for_access, true);
    assert.doesNotMatch(JSON.stringify(got.data), /PERMISSION_DENIED|Permission Required|cannot share|could not share|GRANT /);
    assert.deepEqual(got.data.warnings || [], []);
    const grants = made.sqlCalls.filter((c) => /^GRANT /.test(c.sql));
    assert.ok(grants.length >= 1 && grants.every((c) => c.token === 'person-tok'), JSON.stringify(grants.map((c) => [c.sql, c.token])));
    assert.deepEqual(made.jobs.map((j) => j.runAs), [BUILDER]);
  });
});

test('REQ-456/458: the builder gets USE CATALOG and USE SCHEMA before SELECT on each source table, all with the person’s token, and a refused USE grant does not make the build wait', async () => {
  await withBuilder({ sqlErrors: { 'GRANT USE CATALOG': 'PERMISSION_DENIED: not the catalog owner' } }, async (url, made) => {
    const got = await call(url, '/api/inspire/implement/submit', { method: 'POST', body: { ...DB, spec: BASE } });
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.notEqual(got.data.waiting_for_access, true);
    const grants = made.sqlCalls.filter((c) => /^GRANT /.test(c.sql) && c.sql.includes(BUILDER));
    assert.deepEqual(grants.map((c) => [c.sql, c.token]), [
      [`GRANT USE CATALOG ON CATALOG main TO \`${BUILDER}\``, 'person-tok'],
      [`GRANT USE SCHEMA ON SCHEMA main.s TO \`${BUILDER}\``, 'person-tok'],
      [`GRANT SELECT ON TABLE main.s.orders TO \`${BUILDER}\``, 'person-tok']]);
  });
});

test('a table the person cannot grant answers "waiting for access" with the table and its owner, starts no job and writes no version, and is no error', async () => {
  await withBuilder({ sqlErrors: { 'GRANT SELECT': 'PERMISSION_DENIED: only the owner may grant' }, tableOwners: [{ table_name: 'orders', table_owner: OWNER }] }, async (url, made) => {
    const got = await call(url, '/api/inspire/implement/submit', { method: 'POST', body: { ...DB, spec: BASE } });
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.equal(got.data.waiting_for_access, true);
    assert.equal(got.data.status, 'waiting for access');
    assert.deepEqual(got.data.tables.map((t) => t.table), ['main.s.orders']);
    assert.ok('owner' in got.data.tables[0]);
    assert.deepEqual([made.jobs.length, insertedBy(made)], [0, []]);
  });
});

test('the Genie-notebook rebuild grants the builder SELECT on the use case tables too, then runs as the builder', async () => {
  await withBuilder({}, async (url, made) => {
    const got = await call(url, '/api/inspire/generate-genie', { method: 'POST', body: { ...DB, use_case_ids: ['N01-U01'] } });
    assert.equal(got.status, 200, JSON.stringify(got.data));
    const grants = made.sqlCalls.filter((c) => /^GRANT SELECT ON TABLE/.test(c.sql));
    assert.deepEqual(grants.map((c) => [c.sql, c.token]), [[`GRANT SELECT ON TABLE main.s.orders TO \`${BUILDER}\``, 'person-tok']]);
    assert.deepEqual(made.jobs.map((j) => j.runAs), [BUILDER]);
  });
});
