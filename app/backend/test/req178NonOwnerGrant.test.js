const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');
const RP = require('../lib/routePolicy');
const { makeApp, listen } = require('./support/implementApp');

// REQ-178: a grant on a built App's sources or audience needs the build owner. A person who is not the owner and holds no MANAGE is
// refused (403) by the real route policy before any side effect: no GRANT, no other write to SQL, no non-GET call to the platform.
const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01';
const OWNER = 'owner@x';
const STRANGER = 'stranger@x';
const TOKEN = 'person-tok';
const VIEW = 'main.s.orders_scope';
const ROUTES = [
  ['app-reads (audience)', `/api/inspire/implement/app-reads?${Q}`, { action: 'grant' }],
  ['grant-access (sources)', `/api/inspire/implement/grant-access?${Q}&kind=source_tables`, { tables: ['main.s.orders'] }],
];
const WRITE = /^\s*(GRANT|REVOKE|INSERT|UPDATE|DELETE|MERGE|CREATE|ALTER|DROP|TRUNCATE|COPY)\b/i;

function harness(email) {
  const grants = [];
  const rows = () => [
    { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: email },
    { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: email },
    { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: email },
    ...(email === OWNER ? [{ level: 'schema', privilege: 'MANAGE', principal: OWNER, mine: 'true', me: OWNER }] : []),
  ];
  const history = [{
    session_id: 42, use_case_id: 'N01-U01', spec_version: 3, status: 'ready_with_warnings', app_name: 'riverside-assets', created_by: OWNER,
    spec_json: JSON.stringify({ use_case_id: 'N01-U01', config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' }, outputs: { app: true } }),
    asset_status: JSON.stringify({ app: { state: 'ready', spec_version: 3, views: [VIEW], access_mode: 'user' } }),
  }];
  return { grants, overrides: {
    useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' },
    history, forwardedToken: TOKEN, forwardedEmail: email,
    statements: {
      'system.information_schema.catalogs': () => ({ rows: rows() }),
      'GRANT ': (sql, _p, token) => { grants.push([sql, token]); return { rows: [] }; },
    },
    responses: { 'GET /api/2.0/permissions/apps/riverside-assets': [{ access_control_list: [{ user_name: OWNER, all_permissions: [{ permission_level: 'IS_OWNER' }] }] }, 200] },
  } };
}

// The gate server.js mounts: the person comes from the forwarded headers; they hold no MANAGE on the App and the owner is the record's.
function policyFor(w) {
  return RP.createRoutePolicy({
    enforce: () => true, appName: () => 'inspire-host', appDatabase: () => 'main.inspire',
    personOf: (req) => RP.forwardedPerson(req.headers), personToken: (req) => String(req.headers['x-forwarded-access-token'] || ''),
    readAcl: async () => ({ ok: false, status: 403, data: { error_code: 'PERMISSION_DENIED' } }),
    readMe: async () => ({ ok: true, data: {} }), readLauncher: async () => '', runRecorded: async () => false,
    readHistory: async (req, sid) => w.overrides.history.filter((r) => String(r.session_id) === String(sid)).map((r) => I.parseImplementRow(r)),
  });
}

async function run(email, route, body) {
  const w = harness(email);
  const made = makeApp(w.overrides, { mount: (app) => RP.enforceRoutePolicy(app, policyFor(w)) });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(srv.url + route, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': email, 'x-forwarded-access-token': TOKEN }, body: JSON.stringify(body) });
    const text = await resp.text();
    return { status: resp.status, text, w, writes: made.sqlCalls.filter((c) => WRITE.test(String(c.sql))), platform: (made.appCalls || []).filter((c) => c.method !== 'GET') };
  } finally { await srv.close(); }
}

for (const [name, route, body] of ROUTES) {
  test(`REQ-178: a non-owner without MANAGE is refused on ${name} before any side effect`, async () => {
    const got = await run(STRANGER, route, body);
    assert.equal(got.status, 403, got.text);
    assert.equal(got.w.grants.length, 0, 'no GRANT statement reaches SQL');
    assert.deepEqual(got.writes, [], 'no other write reaches SQL');
    assert.deepEqual(got.platform, [], 'no write reaches the platform');
    assert.ok(!got.text.includes('GRANT '), 'no grant SQL is handed to a person who may not run it');
  });

  test(`REQ-178 must-keep: the build owner's same request on ${name} does issue the grant, with their own token`, async () => {
    const got = await run(OWNER, route, body);
    assert.equal(got.status, 200, got.text);
    assert.ok(got.w.grants.length > 0, 'the owner runs grants');
    assert.ok(got.w.grants.every(([, token]) => token === TOKEN), 'with the person token');
  });
}
