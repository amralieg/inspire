// REQ-1184: every route that uses the App (service principal) token is on the audited list of req593a_identity, each for a named reason.
// A route not on the list is an unaudited App-token route. Must-keep: the real source has none. Must-fail: a route switched from the
// person token to the App token in the real source, or a new route using it, is caught.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { routeParts, tokenSites } = require('./support/routeScan');

const backend = path.join(__dirname, '..');
const SOURCES = ['server.js', 'implementRoutes.js', 'macroRoutes.js',
  ...fs.readdirSync(path.join(backend, 'lib')).filter((f) => f.endsWith('.js')).map((f) => `lib/${f}`)];
const SP_TOKEN = /\b(appOwnToken|appTokenOf|appToken|appWriteTokenOf|spTokenCache|SERVICE_TOKEN)\b/;
const MIDDLEWARE = new Set(['requireToken', 'rejectUnsafeQueryPath', 'appOwnToken']);

const audit = fs.readFileSync(path.join(__dirname, 'req593a_identity.test.js'), 'utf8');
const listed = new Set([...audit.slice(audit.indexOf('const SP_ALLOWED')).matchAll(/^\s+'((?:GET|POST|PUT|PATCH|DELETE) [^']+)':/gm)].map((m) => m[1]));

const usersOf = (text) => Object.entries(routeParts(text, MIDDLEWARE))
  .filter(([, parts]) => parts.some((p) => tokenSites(p, SP_TOKEN).length)).map(([k]) => k);
const unaudited = (texts) => [...new Set(texts.flatMap(usersOf))].filter((k) => !listed.has(k)).sort();
const real = SOURCES.map((rel) => fs.readFileSync(path.join(backend, rel), 'utf8'));

test('REQ-1184 must-keep: the audited list is read, and no real route uses the App token off the list', () => {
  assert.ok(listed.size > 20 && listed.has('GET /api/catalogs'), 'the list parses');
  const used = new Set(real.flatMap(usersOf));
  assert.ok(used.size > 20, 'the scan sees App-token routes');
  assert.deepEqual(unaudited(real), []);
});

test('REQ-1184 must-fail: a real person-token route switched to the App token is an unaudited route', () => {
  const at = real.findIndex((t) => t.includes("app.get('/api/inspire/implement/columns'"));
  assert.ok(at >= 0);
  const text = real[at];
  const start = text.indexOf("app.get('/api/inspire/implement/columns'");
  const rest = text.slice(start);
  assert.match(rest, /= (req\.dbToken|appReadToken\(req\));/);
  const switched = text.slice(0, start) + rest.replace(/= (req\.dbToken|appReadToken\(req\));/, '= await appTokenOf(req);');
  const texts = real.map((t, i) => (i === at ? switched : t));
  assert.deepEqual(unaudited(texts), ['GET /api/inspire/implement/columns']);
});

test('REQ-1184 must-fail: a new route using the App token, directly or through a helper, is unaudited', () => {
  const direct = "app.get('/api/brand-new-read', requireToken, async (req, res) => { res.json(await list(await appOwnToken())); });";
  const helper = "async function viaHelper(req) { return appTokenOf(req); }\napp.post('/api/brand-new-write', requireToken, viaHelper);";
  assert.deepEqual(unaudited([direct]), ['GET /api/brand-new-read']);
  assert.deepEqual(unaudited([helper]), ['POST /api/brand-new-write']);
  assert.deepEqual(unaudited(["app.get('/api/brand-new-read', requireToken, async (req, res) => { res.json(await list(req.dbToken)); });"]), []);
});
