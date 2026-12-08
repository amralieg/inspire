'use strict';
// REQ-593a C47-S01 T-S01-06: a SCAN, not a list of today's lines. Every route the policy runs as the person is read together with the handler
// functions it names (server.js, implementRoutes.js). A handler that reaches UC data or metadata AND uses an App-token helper must be one of the
// five allowed reasons (spec section 3d); each reason is recognised in the code itself. A new App-token read of UC data in a person route fails here.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROUTE_POLICY } = require('../lib/routePolicy');

const backend = path.join(__dirname, '..');
const SOURCES = ['server.js', 'implementRoutes.js'];
const SP_TOKEN = /\b(appOwnToken|appTokenOf|appToken|appWriteTokenOf|spTokenCache|SERVICE_TOKEN|spToken)\b/;
const UC_READ = /information_schema|unity-catalog\/(tables|schemas|catalogs|table-constraints)|\b(listTables|listSchemas|listCatalogs|listedScope|scopeTables|probeTable|readTableColumns)\(|\b(SELECT|DESCRIBE|SHOW)\b[^`'"\n]*\b(FROM|TABLE|SCHEMAS|TABLES|COLUMNS)\b/;
// The five reasons. Each is a test of the route and its handler text.
const REASONS = {
  'the App\'s own grant rows (REQ-418)': (key, text) => /grantRows|grantSourceAccess|grantNewAppsAccess|accessRowsOf|useCaseSchemaRows|sourceAccess|appCatalogGrants|effective-permissions|createSchema|grantAccess|inspire_readable/.test(text),
  'the access request POST (D-C49-02)': (key) => /\/api\/access-request/.test(key),
  'the App\'s own database and tracking tables': (key) => Boolean(ROUTE_POLICY[key] && ROUTE_POLICY[key].appDatabase),
  'job create, run, status and cancel': (key, text) => /jobs\/|triggerInspireNotebookJob/.test(text),
  'system tables for the run\'s own bookkeeping': (key, text) => /\bsystem\.\w+/.test(text),
};

function closeOf(t, i) {
  const open = t[i];
  const close = open === '(' ? ')' : '}';
  let depth = 0;
  for (let k = i; k < t.length; k += 1) {
    const c = t[k];
    if (c === "'" || c === '"' || c === '`') { for (k += 1; k < t.length && t[k] !== c; k += 1) if (t[k] === '\\') k += 1; continue; }
    if (c === '/' && t[k + 1] === '/') { while (k < t.length && t[k] !== '\n') k += 1; continue; }
    if (c === open) depth += 1;
    else if (c === close) { depth -= 1; if (depth === 0) return k; }
  }
  return t.length;
}

// route key -> the text of its handler plus the functions it names (one level, same file)
function handlers(text) {
  const out = {};
  for (const m of text.matchAll(/\bapp\.(get|post|put|patch|delete|all)\(\s*(['"`])((?:(?!\2)[^\n])*)\2/g)) {
    const start = m.index + 4 + m[1].length;
    let body = text.slice(start, closeOf(text, start) + 1);
    for (const id of new Set(body.slice(m[0].length - 4 - m[1].length).match(/\b[A-Za-z_]\w*\b/g) || [])) {
      const d = new RegExp(`(?:^|\\n)\\s*(?:async\\s+)?function\\s+${id}\\s*\\(|(?:^|\\n)\\s*const\\s+${id}\\s*=\\s*(?:async\\s*)?(?:function\\b|\\([^)]*\\)\\s*=>)`).exec(text);
      const b = d ? text.indexOf('{', text.indexOf(')', d.index + 1)) : -1;
      if (b > 0) body += `\n${text.slice(d.index, closeOf(text, b) + 1)}`;
    }
    out[`${m[1].toUpperCase()} ${m[3]}`] = body;
  }
  return out;
}

const personRoutes = () => Object.keys(ROUTE_POLICY).filter((k) => ROUTE_POLICY[k].identity === 'person');
const unexplained = (all, keys = personRoutes()) => keys.filter((k) => all[k] && SP_TOKEN.test(all[k]) && UC_READ.test(all[k])
  && !Object.values(REASONS).some((is) => is(k, all[k]))).sort();
const scanned = () => Object.assign({}, ...SOURCES.map((f) => handlers(fs.readFileSync(path.join(backend, f), 'utf8'))));

test('T-S01-06: no person route reads UC data with an App-token helper unless it is one of the five named reasons', () => {
  const all = scanned();
  const keys = personRoutes();
  assert.ok(keys.length >= 25 && keys.filter((k) => all[k]).length >= 20, 'the scan sees the person routes and their handlers');
  assert.deepEqual(unexplained(all), [], 'a person route reads UC data with the App token: read it with the person token, or it is one of the five allowed reasons');
});

test('T-S01-06: the Discover launch reads its metadata through the person-token snapshot, and the job param is job-only', () => {
  const server = fs.readFileSync(path.join(backend, 'server.js'), 'utf8');
  const launch = server.split('async function launchDiscover')[1].split('triggerInspireNotebookJob')[0];
  assert.match(launch, /snapshotForLaunch\(\{[^}]*personToken: personTokenOf\(req\)/);
  assert.doesNotMatch(launch, /appOwnToken|appTokenOf|appWriteTokenOf/);
  assert.ok(require('../lib/inspireJobParams').INSPIRE_JOB_ONLY_PARAM_KEYS.includes('21_metadata_snapshot'));
});

test('T-S01-06 must-fail: a person route that lists tables with the App token is caught; one that uses the person token, or a named reason, is not', () => {
  const ok = "app.get('/api/x', requireToken, async (req, res) => { res.json(await listTables(dbFetch, req.dbHost, personTokenOf(req), 'c', 's')); });";
  const bad = ok.replace('personTokenOf(req)', 'await appOwnToken()');
  const job = "app.get('/api/x', requireToken, async (req, res) => { await dbFetch(host, await appOwnToken(), '/api/2.1/jobs/run-now'); });";
  const sys = "app.get('/api/x', requireToken, async (req, res) => { await executeSql(h, await appOwnToken(), w, 'SELECT * FROM system.billing.usage'); });";
  const ghost = "app.get('/api/x', requireToken, async (req, res) => { await executeSql(h, await appOwnToken(), w, 'SELECT * FROM main.s.t'); });";
  const one = (src, key = 'GET /api/x') => unexplained(handlers(src), [key]);
  assert.deepEqual(one(ok), []);
  assert.deepEqual(one(bad), ['GET /api/x']);
  assert.deepEqual(one(ghost), ['GET /api/x']);
  assert.deepEqual(one(job), []);
  assert.deepEqual(one(sys), []);
  assert.deepEqual(one(bad, 'POST /api/access-request'), [], 'no handler of that key, nothing to flag');
});
