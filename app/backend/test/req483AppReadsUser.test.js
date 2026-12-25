// REQ-483: a new App is always shared with the workspace group admins (CAN_MANAGE) and may be shared with users. Neither is a Unity Catalog grantee,
// so a person who holds every read must read "readable", never "the App cannot read part of its data". Self-contained: it carries its own
// workspace, so it fails on the code before the fix whatever version of appReadsUser.test.js sits beside it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01';
const VIEW = 'main.s.orders_scope';
const ME = 'amr@x';
const NEW = 'new.viewer@x';
const ALL = ['USE CATALOG', 'USE SCHEMA', 'SELECT', 'READ METADATA'];
const LEVEL = { 'USE CATALOG': 'catalog', 'USE SCHEMA': 'schema' };

test('REQ-483: admins and users in the App permission list are never viewers who need a grant', async () => {
  const held = { [ME]: ALL, [NEW]: ALL, 'account users': ALL };
  const grants = [];
  const rows = () => [
    { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: ME },
    { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: ME },
    { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: ME },
    { level: 'schema', privilege: 'MANAGE', principal: ME, mine: 'true', me: ME },
    ...Object.entries(held).flatMap(([principal, privileges]) => privileges.map((privilege) => ({ level: LEVEL[privilege] || 'table', privilege, principal, mine: 'false', me: ME }))),
  ];
  const acl = { access_control_list: [
    { user_name: NEW, all_permissions: [{ permission_level: 'CAN_USE' }] },
    { group_name: 'admins', all_permissions: [{ permission_level: 'CAN_MANAGE' }] },
    { group_name: 'users', all_permissions: [{ permission_level: 'CAN_USE' }] },
    { user_name: ME, all_permissions: [{ permission_level: 'IS_OWNER' }] },
    { service_principal_name: 'app-sp', all_permissions: [{ permission_level: 'CAN_MANAGE' }] },
  ] };
  const made = makeApp({
    useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: VIEW, tables_involved: VIEW },
    tokenKind: 'app',
    forwardedToken: 'person-tok',
    history: [{ session_id: 42, use_case_id: 'N01-U01', spec_version: 3, status: 'ready_with_warnings', app_name: 'riverside-assets',
      spec_json: JSON.stringify({ use_case_id: 'N01-U01', config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' }, outputs: { app: true } }),
      asset_status: JSON.stringify({ app: { state: 'ready', spec_version: 3, views: [VIEW], access_mode: 'user' } }) }],
    statements: {
      'system.information_schema.catalogs': () => ({ rows: rows() }),
      'GRANT ': (sql) => { grants.push(sql); return { rows: [] }; },
    },
    responses: { 'GET /api/2.0/permissions/apps/riverside-assets': [acl, 200] },
  });
  const srv = await listen(made.app);
  try {
    const post = async (action) => {
      const resp = await fetch(`${srv.url}/api/inspire/implement/app-reads?${Q}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) });
      return { status: resp.status, data: await resp.json() };
    };
    const checked = await post('check');
    assert.equal(checked.status, 200, JSON.stringify(checked.data));
    assert.deepEqual(checked.data.principals, [NEW, 'account users', ME], 'users is account users, admins is no grantee');
    assert.equal(checked.data.state, 'readable', JSON.stringify(checked.data.tables));
    assert.deepEqual(checked.data.tables, []);
    const granted = await post('grant');
    assert.equal(granted.status, 200, JSON.stringify(granted.data));
    assert.deepEqual(grants, [], 'no grant is asked for admins or users');
  } finally { await srv.close(); }
});
