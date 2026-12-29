const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01';
const APP_TOKEN = 'tok';
const PERSON_TOKEN = 'person-tok';
const SP = 'app-sp-2';
const TABLES = ['main.s.orders', 'main.s.items'];
const BUILT = {
  spec_version: 2, status: 'ready', use_case_id: 'N01-U01', job_id: 77,
  spec_json: JSON.stringify({ use_case_id: 'N01-U01', use_case_name: 'Predict churn', config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' }, outputs: { dashboard: true } }),
  notebook_path: '/W/impl/N01-U01', asset_status: JSON.stringify({ notebook: { state: 'ready', spec_version: 1, result_history: 1 } }), genie_widgets: '[]',
};

const base = (extra = {}) => ({
  useCase: { id: 'N01-U01', use_case: 'Predict churn', primary_table: TABLES[0], tables_involved: TABLES.join(', ') },
  me: { applicationId: SP, displayName: 'riverside-assets' },
  builtAppSp: SP,
  tokenKind: 'app',
  forwardedToken: PERSON_TOKEN,
  history: [BUILT],
  ...extra,
});

async function call(url, route, body) {
  const resp = await fetch(url + route, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  return { status: resp.status, data: await resp.json().catch(() => ({})) };
}

async function probesOf(overrides, run) {
  const made = makeApp(overrides);
  const srv = await listen(made.app);
  try {
    await run(srv.url, made);
  } finally {
    await srv.close();
  }
  const probes = made.sqlCalls.filter((c) => /LIMIT 0/.test(String(c.sql)) && c.token === APP_TOKEN).map((c) => String(c.sql));
  return { joined: probes.filter((s) => s.includes('UNION ALL')), single: probes.filter((s) => !s.includes('UNION ALL')) };
}

const isOneJoin = (got) => got.joined.length === 1 && got.single.length === 0;
const isPerTable = (got) => got.joined.length === 0 && got.single.length === TABLES.length;

test('the implement context probes the App-read sources one table at a time (REQ-1260)', async () => {
  const got = await probesOf(base(), (url) => call(url, `/api/inspire/implement/context?${Q}`));
  assert.ok(isPerTable(got), JSON.stringify(got));
});

test('the preflight probes the sources in one joined statement (REQ-1260, REQ-324)', async () => {
  const got = await probesOf(base(), (url) => call(url, `/api/inspire/implement/preflight?${Q}&result_table=main.inspire.churn_out`));
  assert.ok(isOneJoin(got), JSON.stringify(got));
});

test('the rerun source check (refuseMissingSources) probes one table at a time (REQ-1260)', async () => {
  const got = await probesOf(base(), (url) => call(url, `/api/inspire/implement/rerun?${Q}`, { overrides: {} }));
  assert.ok(isPerTable(got), JSON.stringify(got));
});

test('Let go/inspire read these tables probes joined before and after the grants run (REQ-1260)', async () => {
  let granted = false;
  const rows = [
    { level: 'catalog', privilege: 'OWNER', principal: 'amr@x', mine: 'true', me: 'amr@x' },
    { level: 'catalog', privilege: 'USE_CATALOG', principal: 'account users', mine: 'true', me: 'amr@x' },
    { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'amr@x' },
    { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'amr@x' },
  ];
  const overrides = base({
    me: undefined,
    workspace: ({ token, path: route }) => (route.includes('/scim/v2/Me')
      ? [token === APP_TOKEN ? { displayName: 'inspire-manual', applicationId: 'app-sp-id' } : { userName: 'amr@x', displayName: 'Amr' }]
      : undefined),
    statements: {
      'LIMIT 0': (sql, _p, token) => {
        if (token === APP_TOKEN && !granted && sql.includes('`orders`')) throw new Error("[INSUFFICIENT_PERMISSIONS] Insufficient privileges: User does not have SELECT on Table 'main.s.orders'.");
        return { rows: [] };
      },
      'system.information_schema.catalogs': (_sql, _p, token) => ({ rows: token === APP_TOKEN ? [] : rows }),
      'GRANT ': (_sql, _p, token) => { if (token !== APP_TOKEN) granted = true; return { rows: [] }; },
    },
  });
  const got = await probesOf(overrides, async (url) => {
    const out = await call(url, `/api/inspire/implement/grant-access?${Q}&kind=source_tables`, { tables: TABLES });
    assert.equal(out.status, 200, JSON.stringify(out.data));
  });
  assert.ok(granted, 'the grants ran, so there was a before and an after check');
  assert.ok(got.joined.length >= 2, `before and after both try the joined probe: ${JSON.stringify(got)}`);
});

test('the build (submit) source check probes one table at a time (REQ-1260)', async () => {
  const spec = { use_case_id: 'N01-U01', use_case_name: 'Predict churn', config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' },
    outputs: { dashboard: true, genie_space: true, alert: false, app: true, app_name: 'riverside-assets', app_access: 'sp' } };
  const got = await probesOf(base({ history: [], columns: [] }), (url) => call(url, '/api/inspire/implement/submit', { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', spec }));
  assert.ok(isPerTable(got), JSON.stringify(got));
});
