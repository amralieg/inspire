const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../lib/routePolicy');

// RC3-01: only the scopes the Apps API accepts; unity-catalog and the default iam.* scopes are not settable.
const DOCUMENTED_USER_SCOPES = ['ai-functions', 'ai-gateway', 'apps', 'files', 'genie', 'model-serving', 'postgres', 'sandbox', 'sql', 'vector-search',
  'sql:read', 'sql:restricted-query',
  ...['catalog.catalogs', 'catalog.connections', 'catalog.schemas', 'catalog.tables', 'workspace.workspace'].flatMap((s) => [s, `${s}:read`])];
const personRoutes = () => Object.entries(P.ROUTE_POLICY).filter(([, e]) => e.identity === 'person');
const scopedRoutes = () => Object.entries(P.ROUTE_POLICY).filter(([, e]) => e.identity === 'person' || e.outputWrite === true);

// REQ-418 / D-SL-10B: a route reads with the App's service principal unless it is a who-did-what action of the person.
test('data routes read with the App, and only who-did-what routes keep the person token; an unknown route keeps the person (fail before: the data routes read as the person)', () => {
  // SEC-02 (F3, F5): a read of data or metadata the caller names runs as the person, so the four browse routes moved to the person.
  for (const key of ['GET /api/workspace/list', 'GET /api/catalogs', 'GET /api/catalogs/:catalog/schemas', 'GET /api/tables/:catalog/:schema', 'GET /api/inspire/implement/values']) {
    assert.equal(P.identityFor(key), 'person', key);
  }
  for (const key of ['POST /api/run/check', 'POST /api/output-folder/check']) {
    assert.equal(P.identityFor(key), 'app', key);
  }
  assert.equal(P.identityFor('GET /api/health'), 'app');
  assert.equal(P.identityFor('POST /api/setup/create-database'), 'app');
  for (const key of ['POST /api/access-request', 'POST /api/access-request/check', 'POST /api/inspire/implement/grant-access']) {
    assert.equal(P.identityFor(key), 'person', key);
  }
  // SEC-04 (c23): create-schema runs with the person's own sign-in (was: the App), so the App never acts on a place a person names.
  assert.equal(P.identityFor('POST /api/inspire/implement/create-schema'), 'person');
  assert.equal(P.identityFor('GET /api/not-declared'), 'person');
  assert.equal(P.identityFor(undefined), 'person');
});

test('a tracking route reads with the App in every database, the one it was installed with or another (REQ-418: the person never reads for it)', () => {
  assert.equal(P.identityFor('GET /api/inspire/sessions'), 'app');
  assert.equal(P.identityFor('POST /api/inspire/feedback'), 'app');
});

test('the refusal for a person route with no sign-in names the route and the fix, and carries no token', () => {
  const body = P.noPersonTokenBody('POST /api/access-request');
  assert.equal(body.error, P.NO_PERSON_TOKEN);
  assert.match(body.error, /your own sign-in/);
  assert.match(body.error, /re-run the Inspire installer/);
  assert.deepEqual(body.policy, { route: 'POST /api/access-request', identity: 'person', needs: P.IDENTITIES.person });
});

test('the App user scopes are the who-did-what scopes: the manager check, a Request for Access, a grant or a schema the person makes, and the own-folder share', () => {
  const scopes = P.appUserScopes();
  // SEC-02 (D6): the browse, principals and workspace reads of the person add catalog.schemas:read, catalog.tables:read and files (iam.access-control:read is a default scope, RC3-01).
  assert.deepEqual(scopes, ['apps', 'catalog.catalogs:read', 'catalog.schemas:read', 'catalog.tables:read', 'files', 'sql', 'workspace.workspace']);
  assert.deepEqual(scopes.filter((s) => !DOCUMENTED_USER_SCOPES.includes(s)), [], 'not a documented Databricks Apps user scope');
  for (const [key, entry] of scopedRoutes()) {
    assert.ok(entry.scopes.length, `${key} names no scope`);
    for (const scope of entry.scopes) assert.ok(P.scopeCovers(scopes, scope) || P.DEFAULT_USER_SCOPES.includes(scope), `${key}: ${scope} is not in the App scope list`);
  }
  const used = new Set([...P.MANAGER_SCOPES, ...scopedRoutes().flatMap(([, e]) => e.scopes)]);
  assert.deepEqual(scopes.filter((s) => !used.has(s)), [], 'a scope no person route needs');
});

test('the scope list drops a scope when no route needs it and adds one a new person route needs (must-fail)', () => {
  const table = {
    'GET /a': { identity: 'person', scopes: ['sql'] },
    'GET /b': { identity: 'app', why: 'reads the tracking tables of the App', scopes: ['files'] },
  };
  assert.deepEqual(P.appUserScopes(table), ['apps', 'sql']);
  assert.deepEqual(P.appUserScopes({ ...table, 'GET /c': { identity: 'person', scopes: ['catalog.tables:read'] } }), ['apps', 'catalog.tables:read', 'sql']);
  const both = { ...table, 'GET /c': { identity: 'person', scopes: ['workspace.workspace:read'] }, 'POST /d': { identity: 'app', outputWrite: true, scopes: ['workspace.workspace'] } };
  assert.deepEqual(P.appUserScopes(both), ['apps', 'sql', 'workspace.workspace'], 'the write scope covers the read one');
  assert.deepEqual(P.appUserScopes({ ...both, 'POST /d': { identity: 'app', scopes: ['workspace.workspace'] } }), ['apps', 'sql', 'workspace.workspace:read'],
    'an App route that writes no output check adds no scope');
  assert.equal(P.scopeCovers(['workspace.workspace'], 'workspace.workspace:read'), true);
  assert.equal(P.scopeCovers(['workspace.workspace:read'], 'workspace.workspace'), false, 'a read scope never covers a write');
  assert.equal(P.scopeCovers(['catalog.tables'], 'catalog.schemas:read'), false);
});

test('only the own-folder check writes with the person (the App writes the output itself), and the person routes are the who-did-what actions', () => {
  const writers = scopedRoutes().filter(([, e]) => e.outputWrite === true).map(([key]) => key).sort();
  assert.deepEqual(writers, ['POST /api/output-folder/check'], 'the one person route that shares the person\'s own folder with the App');
  assert.deepEqual(P.ROUTE_POLICY['POST /api/output-folder/check'].scopes, P.OUTPUT_WRITE_SCOPES);
  // SEC-02: every read of data or metadata the caller names is a person route too (the who-did-what actions stay).
  assert.deepEqual(personRoutes().map(([key]) => key).sort(), ["GET /api/catalogs", "GET /api/catalogs/:catalog/schemas", "GET /api/inspire/implement/columns", "GET /api/inspire/implement/principals", "GET /api/inspire/implement/table-lookup", "GET /api/inspire/implement/values", "GET /api/inspire/scope/counts", "GET /api/inspire/value/answers", "GET /api/tables/:catalog/:schema", "GET /api/workspace/export", "GET /api/workspace/list", "GET /api/workspace/status", "POST /api/access-request", "POST /api/access-request/check", "POST /api/data-management/columns", "POST /api/grouping/profile", "POST /api/inspire/domains/propose", "POST /api/inspire/implement/create-schema", "POST /api/inspire/implement/grant-access", "POST /api/inspire/implement/group-counts", "POST /api/inspire/implement/readiness", "POST /api/inspire/implement/swaps", "POST /api/inspire/plan/sort", "POST /api/inspire/scope/classify", "POST /api/inspire/usecases/assign", "POST /api/inspire/value/case-plan", "POST /api/inspire/value/estimate", "POST /api/inspire/value/filter", "POST /api/inspire/value/scope", "POST /api/money/currency-rates", "POST /api/money/rate-sample", "POST /api/money/value-preview", "POST /api/relationships", "PUT /api/inspire/value/answers"]);
});

test('a path inside a recorded output folder matches only on a path boundary, after the path is made canonical', () => {
  assert.equal(P.canonicalPath('/Workspace//Users/x/./out/../out/a/'), '/Users/x/out/a');
  assert.equal(P.canonicalPath('/Volumes/Main/Sales/Files/Report.PDF'), '/Volumes/main/sales/files/Report.PDF');
  assert.equal(P.canonicalPath('relative/path'), '');
  assert.equal(P.outputFolderOf('./../demos/', '/Shared/inspire-ai/dbx_inspire_ai_agent'), '/Shared/demos');
  assert.equal(P.outputFolderOf('./../demos/', ''), '');
  assert.equal(P.outputFolderOf('/Workspace/Users/a/out', ''), '/Users/a/out');
});

test('the person routes the owner setup wizard calls are covered by the App scope list, and the wizard reads no data as the person', () => {
  const src = path.resolve(__dirname, '..', '..', 'frontend', 'src');
  const called = new Set();
  for (const rel of ['pages/SetupWizard.jsx', 'App.jsx']) {
    for (const m of fs.readFileSync(path.join(src, rel), 'utf8').matchAll(/(?:fetch|bootRead)\(\s*[`'"](\/api\/[^`'"?$]*)/g)) called.add(m[1]);
  }
  const asKey = (p) => (p === '/api/catalogs' ? 'GET /api/catalogs' : p.startsWith('/api/catalogs/') ? 'GET /api/catalogs/:catalog/schemas' : `GET ${p}`);
  const wizardPerson = [...called].map(asKey).filter((key) => P.ROUTE_POLICY[key] && P.ROUTE_POLICY[key].identity === 'person').sort();
  // SEC-02 (F5): the picker reads run as the person (reverses REQ-418), and the App scope list covers them.
  assert.deepEqual(wizardPerson, ['GET /api/catalogs', 'GET /api/catalogs/:catalog/schemas']);
  for (const key of wizardPerson) for (const scope of P.ROUTE_POLICY[key].scopes) assert.ok(P.scopeCovers(P.appUserScopes(), scope), `${key}: ${scope}`);
});

// REQ-593a/b (D-593-C1, reverses REQ-418 D-SL-10B for data reads): the App's service principal only runs jobs; every data read or discovery
// check runs with the signed-in person's own token. The launch read check reads the picked tables, so it is a person route.
test('T-593C1-01: the launch read check reads the picked tables with the person, never the App (fail before: identity app)', () => {
  assert.equal(P.identityFor('POST /api/run/check'), 'person');
  assert.ok(P.scopeCovers(P.appUserScopes(), 'sql'), 'the App user scopes cover the person read check');
  // The job launch itself stays the App's: Databricks Apps has no user scope for the Jobs API (docs: dev-tools/databricks-apps/auth).
  assert.equal(P.identityFor('POST /api/run'), 'app');
});

// REQ-593e: the App reads all metadata (schemas, columns, keys, tags) as the person and hands the job one snapshot; the App's own token only writes it.
test('T-593L7d-01: launch reads information_schema with the person bearer, writes one snapshot, and hands its path to the job', async () => {
  const MS = require('../lib/metadataSnapshot');
  const sent = [];
  const executeSql = async (host, token, warehouse, sql) => {
    sent.push({ token, sql });
    const view = /information_schema`?\.`?(\w+)/.exec(sql)[1];
    const cols = { schemata: ['catalog_name', 'schema_name'], tables: ['table_catalog', 'table_schema', 'table_name', 'table_type'], columns: ['table_name', 'ordinal_position'] }[view] || ['x'];
    return { manifest: { schema: { columns: cols.map((name) => ({ name, type_name: name === 'ordinal_position' ? 'LONG' : 'STRING' })) } }, result: { data_array: [cols.map((c) => (c === 'ordinal_position' ? '1' : 'a'))] } };
  };
  const writes = [];
  const dbFetch = async (host, token, p, opts) => { writes.push({ token, p, body: JSON.parse(opts.body) }); return { ok: true, status: 200, text: async () => '{}', json: async () => ({}) }; };
  const out = await MS.snapshotForLaunch({ host: 'h', warehouseId: 'w', personToken: 'PERSON', appToken: 'APP', scope: 'cat.sch,cat.other.tbl', folder: '/Workspace/Users/a/out', session: 's1', executeSql, dbFetch });
  assert.ok(sent.length >= 8 && sent.every((s) => s.token === 'PERSON'), 'every information_schema statement runs with the person bearer');
  for (const view of ['schemata', 'tables', 'columns', 'table_constraints', 'key_column_usage', 'referential_constraints', 'table_tags', 'column_tags']) {
    assert.ok(sent.some((s) => s.sql.includes(`information_schema\`.\`${view}\``)), view);
  }
  const saved = writes.filter((w) => w.p === '/api/2.0/workspace/import');
  assert.equal(saved.length, 1);
  assert.ok(writes.every((w) => w.token === 'APP'));
  assert.equal(out.path, '/Workspace/Users/a/out/.inspire_snapshots/s1.json');
  const snap = JSON.parse(Buffer.from(saved[0].body.content, 'base64').toString());
  assert.equal(snap.catalogs.cat.columns.rows[0][1], 1, 'integer columns stay numbers');
  assert.ok(MS.INSPIRE_METADATA_SNAPSHOT_PARAM && require('../lib/inspireJobParams').INSPIRE_JOB_ONLY_PARAM_KEYS.includes(MS.INSPIRE_METADATA_SNAPSHOT_PARAM), 'the job receives the path');
  const source = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  assert.match(source, /snapshotForLaunch\(\{[^}]*personToken: personTokenOf\(req\)/s, 'launchDiscover hands the person token to the snapshot');
});
