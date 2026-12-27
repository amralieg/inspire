// D-SL-10B (REQ-418): Discover and the build check read the source tables with the App's service principal, never the person's token.
// Runs the real createSourceAccess; the planted must-fail is a temp copy of that module that reads as the signed-in person.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const REAL = require.resolve('../lib/sourceAccess');

const TABLES = ['cat_a.sch_b.t1', 'cat_a.sch_b.t2'];
const PERSON = 'person-tok';
const APP = 'app-tok';
const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(body) });

function mutantModule() {
  const src = fs.readFileSync(REAL, 'utf8');
  const marker = 'const reader = app;';
  assert.ok(src.includes(marker), 'the real module reads with the App token');
  const planted = src.replace(marker, 'const reader = P.forwardedTokenOf(req) || app;').replace(/require\('(\.\.?\/)/g, (m, d) => `require('${path.resolve(path.dirname(REAL), d)}/`);
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dsl10b-')), 'sourceAccess.js');
  fs.writeFileSync(file, planted);
  return require(file);
}

async function readersOf(module) {
  const used = new Set();
  const executeSql = async (host, token, wh, sql) => { if (!/information_schema/.test(sql)) used.add(token); return []; };
  const dbFetch = async (host, token, p) => {
    if (p.includes('/policies/table/') || p.endsWith('/Me')) used.add(token);
    return p.includes('/policies/table/') ? reply(200, { policies: [] }) : reply(200, { applicationId: 'sp-id' });
  };
  const SA = module.createSourceAccess({ executeSql, sqlResultToObjects: (r) => r, dbFetch, appToken: async () => APP, logger: { warn() {} } });
  const req = { dbHost: 'https://ws.example', dbToken: PERSON, dbTokenKind: 'request', headers: { 'x-forwarded-access-token': PERSON } };
  await SA.sourceAccess(req, 'wh1', TABLES, 'discover');
  return [...used];
}

test('D-SL-10B: every table probe and policy read of the Discover check runs as the App, not the person', async () => {
  assert.deepEqual(await readersOf(require(REAL)), [APP]);
});

test('D-SL-10B must-fail: a copy that reads as the signed-in person is caught by the same check', async () => {
  assert.notDeepEqual(await readersOf(mutantModule()), [APP]);
});
