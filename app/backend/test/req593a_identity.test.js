// REQ-593a identity audit (test-only). Scans every route registration in the backend source (the handler, and any function it names in the
// same file) for each place an App SP token helper's token is used: appOwnToken, appTokenOf, appToken, appWriteTokenOf, spTokenCache,
// SERVICE_TOKEN, and every name bound to one. Discovery reads Unity Catalog as the signed-in person (forwarded token); the App token is used
// only for the reasons below (spec C47-S01 section 3d, REQ-418), each recognised in the code at the place of use. SP_ALLOWED names the routes
// and the reasons each may use; a use that carries none of its route's reasons, a route not in the list, or a reason a route no longer uses fails.
// SP_KNOWN_READS (the debt list) is empty: no route reads Unity Catalog metadata for a person with the App token.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { closeOf, routeParts, routeTexts, tokenSites } = require('./support/routeScan');

const backend = path.join(__dirname, '..');
const SOURCES = ['server.js', 'implementRoutes.js', 'macroRoutes.js',
  ...fs.readdirSync(path.join(backend, 'lib')).filter((f) => f.endsWith('.js')).map((f) => `lib/${f}`)];

// Each reason is a test of the text at the place of use (the statement and the 2 lines before it).
const REASONS = {
  grants: ["the App's own grants and access on what the person picked (REQ-418, REQ-420, REQ-522)",
    /\b(spGrantedCatalogs|schemaInspireStates|pickableRows|inspire_readable|heldOn|runProbe|useCaseSchemaRows|builderIdentity|appIdentity)\b/],
  accessRequest: ['an access request sends a message and reads no data (D-C49-02)', /\baccessRequestCall\b/],
  appDatabase: ["the App's own database and tracking tables",
    /\b(fetchInspireSessionWidgetRow|loadHistory|loadUseCase|loadSession|useCasesTables|readAnswers|appendAnswers|VA\.\w+Sql|controlLog\w*|__inspire_\w+)\b/],
  jobs: ['job create, run, status and cancel', /\/api\/2\.\d\/jobs\/|\b(refreshJobValueTags|triggerInspireNotebookJob)\b/],
  system: ["system tables for the run's own bookkeeping", /\bsystem\.\w+/],
  signIn: ["the App's own sign-in, identity and warehouse (reads no Unity Catalog data)", /\b(SCIM_ME_PATH|readMeFor)\b|\/api\/2\.0\/sql\/warehouses/],
  model: ['a model serving call (reads no Unity Catalog data)', /\b(chatCall|invokeChatModel|invokeWithEffort|appChatModels)\b/],
  output: ['the App writes the run output itself (REQ-418)', /\boutputPlan\b/],
};

const SP_ALLOWED = {
  'GET /api/connection-test': ['signIn'],
  'GET /api/me': ['signIn'],
  'GET /api/catalogs': ['grants'],
  'GET /api/catalogs/:catalog/schemas': ['grants'],
  'GET /api/tables/:catalog/:schema': ['grants'],
  'POST /api/demo-data/start': ['output'],
  'POST /api/run/check': ['grants'],
  'POST /api/output-folder/check': ['output'],
  'GET /api/run/:runId': ['jobs'],
  'GET /api/inspire/session': ['jobs'],
  'GET /api/inspire/sessions': ['appDatabase'],
  'GET /api/inspire/implement/lakebase': ['grants'],
  'POST /api/inspire/implement/grant-access': ['appDatabase'],
  'POST /api/inspire/implement/create-schema': ['grants', 'appDatabase', 'signIn'],
  'POST /api/access-request/check': ['accessRequest'],
  'POST /api/access-request': ['accessRequest'],
  'POST /api/money/rate-sample': ['appDatabase'],
  'POST /api/money/currency-rates': ['appDatabase'],
  'POST /api/money/value-preview': ['appDatabase'],
  'POST /api/inspire/value/case-plan': ['appDatabase'],
  'POST /api/inspire/value/filter': ['appDatabase'],
  'POST /api/inspire/value/run-review': ['appDatabase'],
  'GET /api/inspire/value/answers': ['appDatabase'],
  'PUT /api/inspire/value/answers': ['appDatabase'],
  'GET /api/inspire/value/answers/history': ['appDatabase'],
  'POST /api/inspire/value/answers/undo': ['appDatabase'],
  'POST /api/grouping/profile': ['appDatabase'],
  'POST /api/inspire/docs/translate': ['model'],
  'POST /api/inspire/docs/infographic-pick': ['model'],
};

const SP_KNOWN_READS = [];

const SP_TOKEN = /\b(appOwnToken|appTokenOf|appToken|appWriteTokenOf|spTokenCache|SERVICE_TOKEN)\b/;
const MIDDLEWARE = new Set(['requireToken', 'rejectUnsafeQueryPath', 'appOwnToken']);

// route key -> the places its handler (and the functions it names) uses an App token
const spUses = (text) => Object.fromEntries(Object.entries(routeParts(text, MIDDLEWARE)).map(([k, parts]) => [k, parts.flatMap((p) => tokenSites(p, SP_TOKEN))]));
const reasonsOf = (site) => Object.keys(REASONS).filter((r) => REASONS[r][1].test(site));

// "<route>: <the use>" for every use that carries none of its route's reasons, and every route that uses the token with no entry at all.
function offenders(uses) {
  const out = [];
  for (const [k, sites] of Object.entries(uses)) {
    if (!sites.length || SP_KNOWN_READS.includes(k)) continue;
    if (!Object.hasOwn(SP_ALLOWED, k)) { out.push(k); continue; }
    for (const site of sites) if (!reasonsOf(site).some((r) => SP_ALLOWED[k].includes(r))) out.push(`${k}: ${site.split('\n').pop().trim()}`);
  }
  return out.sort();
}
const offenderRoutes = (uses) => [...new Set(offenders(uses).map((o) => o.split(': ')[0]))];
const scanOf = (files) => Object.assign({}, ...files.map(([rel, text]) => spUses(text)));
let memo;
const scanned = () => memo || (memo = scanOf(SOURCES.map((rel) => [rel, fs.readFileSync(path.join(backend, rel), 'utf8')])));

test('REQ-593a: no route uses the App SP token except for a named reason at the place of use, and the debt list is empty', () => {
  const uses = scanned();
  assert.ok(Object.keys(uses).length > 100, 'the scan sees the routes');
  assert.deepEqual(SP_KNOWN_READS, [], 'REQ-593a: no route reads Unity Catalog metadata for a person with the App token');
  assert.deepEqual(offenders(uses), [], 'a route uses the App SP token for something that is not an allowed reason; REQ-593a says data reads and discovery run as the signed-in person (forwarded token)');
});

test('the list names only routes that use the SP token, and each reason it names is one the route still uses', () => {
  const uses = scanned();
  const stale = Object.keys(SP_ALLOWED).filter((k) => !(uses[k] && uses[k].length));
  assert.deepEqual(stale, [], 'remove routes that no longer use the SP token from the list');
  const unused = Object.entries(SP_ALLOWED).flatMap(([k, rs]) => rs.filter((r) => !(uses[k] || []).some((site) => reasonsOf(site).includes(r))).map((r) => `${k}: ${r}`));
  assert.deepEqual(unused, [], 'a route names a reason none of its App-token uses carries');
  assert.ok(Object.values(SP_ALLOWED).flat().every((r) => Object.hasOwn(REASONS, r)), 'every reason is one of the named reasons');
});

// The discovery routes read Unity Catalog with the person's token. Switching one of their reads to the App token, in the real source, fails here.
const DISCOVERY_SWITCHES = [
  ['server.js', 'GET /api/catalogs', "app.get('/api/catalogs', requireToken, async (req, res) => {\n  try {\n    const token = req.dbToken;", 'const token = await appOwnToken();'],
  ['server.js', 'GET /api/catalogs/:catalog/schemas', null, null],
  ['server.js', 'GET /api/tables/:catalog/:schema', '    const personToken = req.dbToken;', '    const personToken = await appOwnToken();'],
  ['implementRoutes.js', 'GET /api/inspire/implement/columns', null, null],
];

test('must-fail: a discovery route switched from the person token to the App token is caught in the real source; unchanged it is not', () => {
  const real = Object.fromEntries(['server.js', 'implementRoutes.js'].map((f) => [f, fs.readFileSync(path.join(backend, f), 'utf8')]));
  for (const [file, key, from, to] of DISCOVERY_SWITCHES) {
    const text = real[file];
    const start = text.search(new RegExp(`app\\.${key.split(' ')[0].toLowerCase()}\\('${key.split(' ')[1].replace(/[/:]/g, (c) => `\\${c}`)}'`));
    assert.ok(start >= 0, `${key} is registered in ${file}`);
    let switched;
    if (from) {
      assert.ok(text.includes(from), `${key}: the person read to switch is in ${file}`);
      switched = text.replace(from, from.replace(/const (token|personToken) = req\.dbToken;/, to.trim()));
    } else {
      // the route's first person-token read (req.dbToken, or appReadToken on the build routes) becomes an App-token read
      const body = text.slice(start, closeOf(text, text.indexOf('(', start)) + 1);
      const at = body.search(/= (req\.dbToken|appReadToken\(req\));/);
      assert.ok(at > 0, `${key}: the route reads with the person token`);
      switched = text.slice(0, start) + body.slice(0, at) + text.slice(start + at).replace(/= (req\.dbToken|appReadToken\(req\));/, file === 'server.js' ? '= await appOwnToken();' : '= await appTokenOf(req);');
    }
    assert.ok(!offenderRoutes(scanOf([[file, text]])).includes(key), `${key}: today it reads as the person`);
    assert.ok(offenderRoutes(scanOf([[file, switched]])).includes(key), `${key}: a read switched to the App token is caught`);
  }
});

test('must-fail: a person-token route switched to the SP token is caught, and a route that stays on the person token is not', () => {
  const src = fs.readFileSync(path.join(backend, 'server.js'), 'utf8');
  const sample = "app.get('/api/brand-new-read', requireToken, async (req, res) => { const t = personTokenOf(req); res.json(await readTables(t)); });";
  assert.deepEqual(offenders(spUses(sample)), []);
  assert.deepEqual(offenders(spUses(sample.replace('personTokenOf(req)', 'await appOwnToken()'))), ['GET /api/brand-new-read']);
  assert.deepEqual(offenders(spUses(`${sample}\nasync function viaHelper(req) { return appTokenOf(req); }\napp.post('/api/x', requireToken, viaHelper);`)), ['POST /api/x']);
  assert.ok(src.length > 0);
});

test('the scan reads code, not text: a regex literal or template does not move a bracket, words in a string and a local name are not helpers', () => {
  const helper = 'async function run() { return appOwnToken(); }\n';
  const route = "app.get('/api/r', requireToken, async (req, res) => { const q = String(x).replace(/`/g, ''); const msg = `read run ${req.params.id}`; "
    + 'const run = 1; res.json({ q, msg, run }); });\n';
  const after = "app.get('/api/s', requireToken, async (req, res) => { res.json(await list(await appOwnToken())); });\n";
  const texts = routeTexts(helper + route + after);
  assert.deepEqual(Object.keys(texts), ['GET /api/r', 'GET /api/s'], 'the regex literal with a backtick does not swallow the next route');
  assert.doesNotMatch(texts['GET /api/r'], /appOwnToken/, 'neither "run" in a message nor a local `run` pulls in the function run');
  assert.deepEqual(offenders(spUses(helper + route + after)), ['GET /api/s']);
  assert.deepEqual(offenders(spUses(`${helper}app.get('/api/r', requireToken, async (req, res) => { res.json(await run()); });`)), ['GET /api/r'], 'a named helper that hands back the App token is still followed');
});
