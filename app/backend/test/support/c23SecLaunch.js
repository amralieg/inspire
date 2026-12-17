// c23 security batch: a fake workspace plus the real server process for the Discover launch gate (SEC-02, SEC-03, SEC-06).
// Options of launch(): route ('/api/run' or '/api/run/check'), tables (what the App lists under the picked schema), personProbe ('ok' | 'denied' | 'warehouse'), deniedTables (names the
// person cannot read), appDeniedTables (names the App cannot read), noAppToken (the App's token cannot be got), appProbe ('warehouse': the App's probe fails for a reason that is not a denial), browseTables (names the person may list), policied (tables with a row filter), headers, scope, body (the whole request body, for a route that is not a plain launch such as /api/inspire/plan/start), unseenTables (names the person's GET of the table refuses).
const { fakeWorkspace, startInspire } = require('./serverProcess');

const SP_TOKEN = 'sp-token';
const PERSON = 'person-token';
const PERSON_EMAIL = ['pat.lee', 'example.com'].join('@');
const APP_ENV = { NODE_ENV: 'production', DATABRICKS_CLIENT_ID: 'inspire-client', DATABRICKS_CLIENT_SECRET: 'inspire-secret', INSPIRE_WAREHOUSE_ID: 'wh' };
const SIGNED_IN = { 'x-forwarded-access-token': PERSON, 'x-forwarded-email': PERSON_EMAIL };
const JOB = /^\/api\/2\.[0-9]\/jobs\/(create|run-now|runs\/submit)$/;
const rows = (list) => {
  const keys = Object.keys(list[0] || { x: 1 });
  return [200, { status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: keys.map((name) => ({ name })) } },
    result: { data_array: list.map((r) => keys.map((k) => r[k])) } }];
};
const DENIED = (name) => [400, { status: { state: 'FAILED', error: { message: `[INSUFFICIENT_PERMISSIONS] User does not have SELECT on Table '${name}'.` } } }];
const plain = (sql) => sql.replace(/`/g, '');

function workspaceFor(opts, live) {
  const names = opts.tables;
  return (call) => {
    const url = new URL(`http://x${call.path}`);
    const sql = String((call.body && call.body.statement) || '');
    if (call.path === '/api/2.0/workspace/import' && /\.inspire_snapshots\//.test(String(call.body && call.body.path))) return [200, {}]; // REQ-593a: the launch's snapshot file
    if (call.path === '/oidc/v1/token') return opts.noAppToken ? [401, { error: 'invalid_client' }] : [200, { access_token: SP_TOKEN, expires_in: 3600 }];
    const tableGet = url.pathname.match(/^\/api\/2\.1\/unity-catalog\/tables\/(.+)$/); // unseenTables: names the person's GET of the table refuses (REQ-406: the read plan, before the probe)
    if (tableGet && (opts.unseenTables || []).includes(decodeURIComponent(tableGet[1]))) return [403, { error_code: 'PERMISSION_DENIED', message: 'User does not have SELECT on table.' }];
    if (url.pathname.startsWith('/api/2.0/preview/scim/v2/Me')) {
      return [200, call.token === SP_TOKEN ? { userName: 'sp-app-id', applicationId: 'sp-app-id', displayName: 'inspire-app' } : { userName: PERSON_EMAIL }];
    }
    if (opts.latency && url.pathname === '/api/2.1/unity-catalog/catalogs') return [200, { catalogs: [...new Set(names.map((n) => n.split('.')[0]))].map((name) => ({ name })) }];
    if (opts.latency && url.pathname.startsWith('/api/2.0/permissions/apps/')) return [200, { access_control_list: [{ user_name: 'owner@example.com', all_permissions: [{ permission_level: 'CAN_MANAGE' }] }] }];
    const eff = url.pathname.match(/^\/api\/2\.1\/unity-catalog\/effective-permissions\/(catalog|schema|table)\/(.+)$/);
    if (eff && opts.effBurst) live.inflight -= 1; // effBurst: the call's slot is free again once it answers
    if (eff && call.burst) return [429, { error_code: 'RESOURCE_EXHAUSTED', message: 'rate limited' }, { 'Retry-After': '1' }];
    if (eff) return [200, { privilege_assignments: [{ principal: 'sp-app-id', privileges: (eff[1] === 'schema' && decodeURIComponent(eff[2]).startsWith('main._inspire') ? ['USE_CATALOG', 'USE_SCHEMA', 'SELECT', 'CREATE_TABLE'] : ['USE_CATALOG', 'USE_SCHEMA', 'SELECT']).map((privilege) => ({ privilege })) }] }];
    const policy = url.pathname.match(/^\/api\/2\.1\/unity-catalog\/policies\/table\/(.+)$/);
    if (policy) {
      return (opts.policied || []).includes(decodeURIComponent(policy[1])) ? [200, { policies: [{ policy_type: 'POLICY_TYPE_ROW_FILTER' }] }] : [404, {}];
    }
    const one = url.pathname.match(/^\/api\/2\.1\/unity-catalog\/tables\/([^/]+)$/);
    if (one) {
      const name = decodeURIComponent(one[1]);
      if (call.token === PERSON) {
        live.personGets.push(name);
        if (!(opts.browseTables || names).includes(name)) return [403, { error_code: 'PERMISSION_DENIED', message: `no BROWSE on ${name}` }];
      }
      return [200, { full_name: name }];
    }
    if (url.pathname === '/api/2.0/sql/statements') {
      if (/LIMIT 0/.test(sql)) {
        if (call.token === SP_TOKEN) {
          if (opts.appProbe === 'warehouse') return [400, { status: { state: 'FAILED', error: { message: 'PERMISSION_DENIED: User does not have CAN_USE on warehouse wh.' } } }];
          const appHit = (opts.appDeniedTables || []).find((t) => plain(sql).includes(t));
          return appHit ? DENIED(appHit) : rows([]);
        }
        if (opts.personProbe === 'warehouse') return [400, { status: { state: 'FAILED', error: { message: 'PERMISSION_DENIED: User does not have CAN_USE on warehouse wh.' } } }];
        const hit = (opts.deniedTables || []).find((t) => plain(sql).includes(t));
        if (opts.personProbe === 'denied' && hit) return DENIED(hit);
        return rows([]);
      }
      if (/information_schema/.test(sql)) return rows([]);
      if (/^\s*(CREATE TABLE IF NOT EXISTS|INSERT INTO|DESCRIBE|ALTER TABLE|SELECT 1 AS seen FROM|SELECT [a-z_ ,()]*launched_by FROM)/i.test(sql)) return rows([]); // the plan table of /api/inspire/plan/start and the launch ledger it reads
      if (/__inspire_launch_params/.test(sql)) return rows([]); // REQ-617: a launch past the parameter budget saves its large values in one row
    }
    if (url.pathname === '/api/2.0/workspace/get-status' && url.searchParams.get('path') === '/Shared/inspire/dbx_inspire_ai_agent') {
      return [200, { object_type: 'NOTEBOOK', path: url.searchParams.get('path') }];
    }
    if (url.pathname === '/api/2.1/unity-catalog/schemas') {
      if (opts.layout) return [200, { schemas: [...new Set(names.filter((n) => n.startsWith(`${url.searchParams.get('catalog_name')}.`)).map((n) => n.split('.')[1]))].map((name) => ({ name, catalog_name: url.searchParams.get('catalog_name') })) }];
      return [200, { schemas: [{ name: 's', catalog_name: 'main' }] }];
    }
    if (url.pathname === '/api/2.1/unity-catalog/tables') {
      const only = opts.layout ? `${url.searchParams.get('catalog_name')}.${url.searchParams.get('schema_name')}.` : '';
      return [200, { tables: names.filter((n) => n.startsWith(only)).map((full) => { const [catalog_name, schema_name, name] = full.split('.'); return { name, schema_name, catalog_name, table_type: 'MANAGED' }; }) }];
    }
    if (url.pathname === '/api/2.1/jobs/create') return [200, { job_id: 7 }];
    if (url.pathname === '/api/2.1/jobs/run-now' || url.pathname === '/api/2.1/jobs/runs/submit') return [200, { run_id: 99 }];
    return null;
  };
}

async function launch(opts = {}) {
  const o = { tables: ['main.s.orders'], personProbe: 'ok', headers: SIGNED_IN, scope: 'main.s.orders', ...opts };
  const live = { personGets: [], inflight: 0, peak: 0, throttled: 0 };
  // effBurst: N, the workspace answers 429 to an effective-permissions call that starts while N others are still in flight (each takes 100 ms)
  let delay = o.effBurst ? (call) => {
    if (!/effective-permissions/.test(call.path)) return 0;
    live.inflight += 1; live.peak = Math.max(live.peak, live.inflight);
    call.burst = live.inflight > o.effBurst; if (call.burst) live.throttled += 1;
    return 100;
  } : o.sqlMs ? (call) => (call.path === '/api/2.0/sql/statements' ? o.sqlMs : 0) : o.jobsListMs ? (call) => (/jobs\/list/.test(call.path) ? o.jobsListMs : 0) : null; // sqlMs: every SQL statement takes this long; jobsListMs: the capability probe's jobs list takes this long
  // latency: { rest, sql }, a fixed delay in ms per REST call and per SQL statement
  if (o.latency) delay = (call) => (new URL(`http://x${call.path}`).pathname === '/api/2.0/sql/statements' ? o.latency.sql : o.latency.rest);
  const workspace = await fakeWorkspace(workspaceFor(o, live), { delay });
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: '/Shared/inspire/dbx_inspire_ai_agent', ...APP_ENV, ...(o.latency ? { DATABRICKS_APP_NAME: 'inspire' } : {}) });
    const sent = Date.now();
    const resp = await fetch(`${inspire.url}${o.route || '/api/run'}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...o.headers },
      body: JSON.stringify(o.body || { params: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': o.scope } }) });
    const calls = workspace.calls;
    const data = await resp.json();
    return { sent, status: resp.status, ended: Date.now(), data, text: JSON.stringify(data), calls, live,
      jobs: calls.filter((c) => JOB.test(new URL(`http://x${c.path}`).pathname)) };
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
}

module.exports = { launch, workspaceFor, SIGNED_IN, PERSON_EMAIL, PERSON, SP_TOKEN, APP_ENV, JOB };
