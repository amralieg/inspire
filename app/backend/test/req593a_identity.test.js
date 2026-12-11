// REQ-593a identity audit (test-only). Scans every route registration in the backend source (the handler, and any handler function it names)
// for App SP token use: appOwnToken, appTokenOf, appToken, appWriteTokenOf, spTokenCache, SERVICE_TOKEN. A route that reaches Unity Catalog data
// or metadata must read with the forwarded user token. The only SP uses allowed are SP_ALLOWED (job create/run and the built-App SP path, each with
// its reason); SP_KNOWN_READS is today's debt that REQ-593a reopens (REQ-418/645 decided otherwise on the base) and may only shrink.
// A route not in either list that starts using the SP token, or a new SP route, fails here.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const backend = path.join(__dirname, '..');
const SOURCES = ['server.js', 'implementRoutes.js', 'macroRoutes.js',
  ...fs.readdirSync(path.join(backend, 'lib')).filter((f) => f.endsWith('.js')).map((f) => `lib/${f}`)];

const SP_ALLOWED = {
  'POST /api/auth/sp-token': 'the SP OAuth token helper itself',
  'POST /api/run/:runId/again': 'job run create (run again)',
  'GET /api/run/:runId': 'job run status read',
  'GET /api/run/:runId/output': 'job run output read',
  'GET /api/run/:runId/cancel': 'job run cancel',
  'POST /api/run/:runId/cancel': 'job run cancel',
  'POST /api/inspire/implement/control': 'built-App and job control',
  'POST /api/inspire/implement/rerun': 'job run create (rerun)',
  'POST /api/access-request': 'an access request sends a message and reads no data (D-C49-02)',
};

const SP_KNOWN_READS = [
  'GET /api/workspace/list',
  'GET /api/workspace/export',
  'GET /api/health',
  'GET /api/connection-test',
  'GET /api/defaults',
  'POST /api/setup/verify',
  'POST /api/setup/create-database',
  'GET /api/notebook',
  'POST /api/notebook/republish',
  'GET /api/me',
  'GET /api/catalogs',
  'GET /api/tables/:catalog/:schema',
  'GET /api/warehouses',
  'POST /api/publish',
  'POST /api/publish/upload',
  'POST /api/demo-data/start',
  'POST /api/run/check',
  'POST /api/output-folder/check',
  'GET /api/inspire/session',
  'GET /api/inspire/value/totals',
  'GET /api/inspire/steps',
  'GET /api/inspire/step-results',
  'GET /api/inspire/usecases',
  'POST /api/inspire/usecase-name',
  'POST /api/inspire/ack',
  'POST /api/inspire/feedback',
  'GET /api/inspire/feedback',
  'POST /api/inspire/sync-genie-flags',
  'GET /api/inspire/genie-progress',
  'GET /api/inspire/results',
  'GET /api/inspire/profiles',
  'GET /api/inspire/profiles/:profileId',
  'POST /api/inspire/profiles',
  'GET /api/inspire/sessions',
  'DELETE /api/inspire/session',
  'GET /api/inspire/log',
  'GET /api/workspace/status',
  'GET /api/inspire/implement/context',
  'GET /api/inspire/implement/lakebase',
  'GET /api/inspire/implement/columns',
  'POST /api/relationships',
  'POST /api/data-management/columns',
  'POST /api/inspire/implement/swaps',
  'GET /api/inspire/implement/table-lookup',
  'GET /api/inspire/implement/tables',
  'POST /api/inspire/implement/table-change',
  'POST /api/inspire/implement/group-counts',
  'POST /api/inspire/implement/describe-focus',
  'POST /api/inspire/implement/grant-access',
  'POST /api/inspire/implement/create-schema',
  'GET /api/run/pages',
  'POST /api/inspire/implement/feedback/vibe',
  'POST /api/access-request/check',
  'POST /api/money/rate-sample',
  'POST /api/money/currency-rates',
  'POST /api/money/value-preview',
  'GET /api/inspire/value/marketplace',
  'POST /api/inspire/value/case-plan',
  'POST /api/inspire/value/filter',
  'POST /api/inspire/value/run-review',
  'GET /api/inspire/value/answers',
  'PUT /api/inspire/value/answers',
  'GET /api/inspire/value/answers/history',
  'POST /api/inspire/value/answers/undo',
  'POST /api/money/describe-value',
  'POST /api/grouping/profile',
  'GET /api/inspire/implement/live',
  'POST /api/inspire/docs/save',
  'POST /api/inspire/docs/translate',
  'POST /api/inspire/docs/infographic-pick',
];

const SP_TOKEN = /\b(appOwnToken|appTokenOf|appToken|appWriteTokenOf|spTokenCache|SERVICE_TOKEN)\b/g;
const MIDDLEWARE = new Set(['requireToken', 'rejectUnsafeQueryPath']);

// A '/' starts a regex literal (not division) when the previous significant char cannot end an operand.
function regexAllowed(t, k) {
  let j = k - 1;
  while (j >= 0 && /\s/.test(t[j])) j -= 1;
  if (j < 0 || /[(,=:[!&|?{};+\-*%<>~^]/.test(t[j])) return true;
  return /\b(?:return|typeof|case|in|of|delete|void|throw)$/.test(t.slice(Math.max(0, j - 7), j + 1));
}

function closeOf(t, i) {
  const open = t[i];
  const close = open === '(' ? ')' : '}';
  let depth = 0;
  for (let k = i; k < t.length; k += 1) {
    const c = t[k];
    if (c === "'" || c === '"' || c === '`') { for (k += 1; k < t.length && t[k] !== c; k += 1) if (t[k] === '\\') k += 1; continue; }
    if (c === '/' && t[k + 1] === '/') { while (k < t.length && t[k] !== '\n') k += 1; continue; }
    if (c === '/' && regexAllowed(t, k)) { for (k += 1; k < t.length && t[k] !== '/' && t[k] !== '\n'; k += 1) { if (t[k] === '\\') k += 1; else if (t[k] === '[') { while (k < t.length && t[k] !== ']' && t[k] !== '\n') { if (t[k] === '\\') k += 1; k += 1; } } } continue; }
    if (c === open) depth += 1;
    else if (c === close) { depth -= 1; if (depth === 0) return k; }
  }
  return t.length;
}

// Every route key in the text with the SP token names its handler (inline, or a function it names in the same file) uses.
function spUses(text) {
  const out = {};
  for (const m of text.matchAll(/\bapp\.(get|post|put|patch|delete|all)\(\s*(['"`])((?:(?!\2)[^\n])*)\2/g)) {
    const start = m.index + 4 + m[1].length;
    let body = text.slice(start, closeOf(text, start) + 1);
    const names = new Set(body.slice(m[0].length - 4 - m[1].length).match(/\b[A-Za-z_]\w*\b/g) || []);
    for (const id of names) {
      if (MIDDLEWARE.has(id)) continue;
      const d = new RegExp(`(?:^|\\n)\\s*(?:async\\s+)?function\\s+${id}\\s*\\(|(?:^|\\n)\\s*const\\s+${id}\\s*=\\s*(?:async\\s*)?(?:function|\\()`).exec(text);
      const b = d ? text.indexOf('{', text.indexOf(')', d.index + 1)) : -1;
      if (b > 0) body += `\n${text.slice(d.index, closeOf(text, b) + 1)}`;
    }
    out[`${m[1].toUpperCase()} ${m[3]}`] = [...new Set([...body.matchAll(SP_TOKEN)].map((x) => x[1]))];
  }
  return out;
}

const offenders = (uses) => Object.keys(uses).filter((k) => uses[k].length && !Object.hasOwn(SP_ALLOWED, k) && !SP_KNOWN_READS.includes(k)).sort();
let memo;
const scanned = () => memo || (memo = Object.assign({}, ...SOURCES.map((rel) => spUses(fs.readFileSync(path.join(backend, rel), 'utf8')))));

test('REQ-593a: no route reads with the App SP token beyond the explicit allowlist and the known-debt list', () => {
  const uses = scanned();
  assert.ok(Object.keys(uses).length > 100, 'the scan sees the routes');
  assert.deepEqual(offenders(uses), [], 'a route reads with the App SP token; REQ-593a says data reads and discovery run as the signed-in person (forwarded token)');
});

test('the lists name only routes that exist and use the SP token (the debt list only shrinks)', () => {
  const uses = scanned();
  const stale = [...Object.keys(SP_ALLOWED), ...SP_KNOWN_READS].filter((k) => !(uses[k] && uses[k].length));
  assert.deepEqual(stale, [], 'remove routes that no longer use the SP token from the lists');
  assert.ok(Object.values(SP_ALLOWED).every((why) => why.length > 10), 'every allowed SP use states its reason');
});

test('must-fail: a person-token route switched to the SP token is caught, and a route that stays on the person token is not', () => {
  const src = fs.readFileSync(path.join(backend, 'server.js'), 'utf8');
  const sample = "app.get('/api/brand-new-read', requireToken, async (req, res) => { const t = personTokenOf(req); res.json(await readTables(t)); });";
  assert.deepEqual(offenders(spUses(sample)), []);
  assert.deepEqual(offenders(spUses(sample.replace('personTokenOf(req)', 'await appOwnToken()'))), ['GET /api/brand-new-read']);
  assert.deepEqual(offenders(spUses(`${sample}\nasync function viaHelper(req) { return appTokenOf(req); }\napp.post('/api/x', requireToken, viaHelper);`)), ['POST /api/x']);
  assert.ok(src.length > 0);
});

test('REQ-593a scanner: a quote or backtick inside a regex literal does not end the route handler early or run past it', () => {
  const later = 'async function later() { return appOwnToken(); }';
  for (const re of ["/`/g", "/'/g", '/"/g', "/[`']/g"]) {
    const sample = `app.get('/api/regex-read', requireToken, async (req, res) => { const s = String(req.query.s).replace(${re}, ''); res.json(await readTables(personTokenOf(req), s)); });\n${later}\nconst q = \`x\`;`;
    assert.deepEqual(spUses(sample), { 'GET /api/regex-read': [] }, re);
  }
  const hidden = "app.get('/api/regex-sp', requireToken, async (req, res) => { const s = req.query.s.replace(/`/g, ''); const t = await appOwnToken(); res.json({ s, t, half: 4 / 2 / 1 }); });\nconst x = `later`;";
  assert.deepEqual(spUses(hidden), { 'GET /api/regex-sp': ['appOwnToken'] });
});
