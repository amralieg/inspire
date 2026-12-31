const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const APP_TOKEN = 'tok';
const PERSON = 'person-tok';
const ME = 'pat';
const SP = 'app-sp-2';
const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01';
const TABLE = 'main.s.orders';
const SPEC = {
  use_case_id: 'N01-U01', use_case_name: 'Assess assets',
  config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' },
  outputs: { dashboard: true, genie_space: true, alert: false, app: true, app_name: 'asset-app', app_access: 'sp' },
};
const inspireSees = [
  { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: 'inspire-sp' },
  { level: 'catalog', privilege: 'USE_CATALOG', principal: 'account users', mine: 'true', me: 'inspire-sp' },
  { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'inspire-sp' },
  { level: 'schema', privilege: 'USE_SCHEMA', principal: 'account users', mine: 'true', me: 'inspire-sp' },
  { level: 'table', privilege: 'OWNER', principal: ME, mine: 'false', me: 'inspire-sp' },
  { level: 'table', privilege: 'SELECT', principal: 'inspire-sp', mine: 'true', me: 'inspire-sp' },
];
const INSPIRE_SCHEMA = [
  { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: 'inspire-sp' },
  { level: 'catalog', privilege: 'USE_CATALOG', principal: 'account users', mine: 'true', me: 'inspire-sp' },
  { level: 'schema', privilege: 'OWNER', principal: 'inspire-sp', mine: 'true', me: 'inspire-sp' },
  { level: 'schema', privilege: 'USE_SCHEMA', principal: 'account users', mine: 'true', me: 'inspire-sp' },
];
const schemaOf = (params) => ((params || []).find((p) => p.name === 's') || {}).value;

test('REQ-483: a source the signed-in person owns never blocks Build, the MVP job starts, and one grant click with the person token makes the App read it', async () => {
  const held = new Set();
  const grants = [];
  const personRows = () => [
    { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: ME },
    { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: ME },
    { level: 'table', privilege: 'OWNER', principal: ME, mine: 'true', me: ME },
    { level: 'schema', privilege: 'MANAGE', principal: ME, mine: 'true', me: ME },
  ];
  const heldRows = (me) => [...held].map((sql) => {
    const [, privilege, level] = /^GRANT (USE CATALOG|USE SCHEMA|SELECT|READ METADATA) ON (\w+)/.exec(sql);
    return { level: level.toLowerCase(), privilege, principal: SP, mine: 'false', me };
  });
  const record = { app: SP, tables: [{ table: TABLE, owner: ME, grants: [`GRANT SELECT ON TABLE \`main\`.\`s\`.\`orders\` TO \`${SP}\``] }] };
  const made = makeApp({
    useCase: { id: 'N01-U01', use_case: 'Assess assets', primary_table: TABLE, tables_involved: TABLE },
    me: { applicationId: SP, displayName: 'asset-app' },
    builtAppSp: SP,
    tokenKind: 'app',
    forwardedToken: PERSON,
    history: [{
      session_id: 42, use_case_id: 'N01-U01', spec_version: 3, status: 'ready_with_warnings', app_name: 'asset-app',
      spec_json: JSON.stringify({ use_case_id: 'N01-U01', config: SPEC.config, outputs: { app: true } }),
      asset_status: JSON.stringify({ app: { state: 'ready', spec_version: 3, unread: record }, notebook: { state: 'ready', spec_version: 3 } }),
    }],
    columns: [],
    statements: {
      'system.information_schema.catalogs': (_s, params, token) => ({ rows: schemaOf(params) === 'inspire' ? INSPIRE_SCHEMA : [...(token === PERSON ? personRows() : inspireSees), ...heldRows(token === PERSON ? ME : 'inspire-sp')] }),
      'GRANT ': (sql, _p, token) => { grants.push([sql, token]); held.add(sql); return { rows: [] }; },
    },
  });
  const srv = await listen(made.app);
  const post = async (route, body) => {
    const resp = await fetch(srv.url + route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: resp.status, data: await resp.json() };
  };
  try {
    const plan = await post('/api/inspire/implement/plan', { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', spec: SPEC });
    assert.equal(plan.status, 200, JSON.stringify(plan.data));
    assert.equal(plan.data.summary.app_reads.blocking, undefined, 'Build is never blocked');
    assert.deepEqual(plan.data.summary.app_reads.tables.map((t) => t.table), [TABLE], 'the owned source is warned about once');
    const submit = await post('/api/inspire/implement/submit', { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', spec: SPEC });
    assert.equal(submit.status, 200, JSON.stringify(submit.data));
    assert.equal(made.jobs.length, 1, 'the build job starts');
    assert.deepEqual(grants, [], 'nothing is granted silently by Build');
    const click = await post(`/api/inspire/implement/app-reads?${Q}`, { action: 'grant' });
    assert.equal(click.status, 200, JSON.stringify(click.data));
    assert.ok(grants.length > 0, 'the click runs grants');
    for (const [sql, token] of grants) {
      assert.equal(token, PERSON, `${sql} runs with the person's own sign-in`);
      assert.match(sql, new RegExp(`TO \`${SP}\`$`), 'granted to the App identity only');
    }
    assert.equal(click.data.refused, false);
    assert.equal(click.data.state, 'readable');
    assert.deepEqual(click.data.tables, []);
    const again = await post(`/api/inspire/implement/app-reads?${Q}`, { action: 'check' });
    assert.equal(again.data.state, 'readable', 'the App reads the table after the grant');
  } finally { await srv.close(); }
});
