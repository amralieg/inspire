// D-SL-10B (Amr): Inspire itself runs as the App service principal for everything (Discover, builds, lists).
// Row-named proof on the real source-access check (Discover) and the real read plan (run lists): with a person token forwarded on the
// request, every workspace call carries the service principal's token. The planted must-fail wires the App-token provider to hand back
// the person's token (a stub in the test, never src); the same assertion catches it.
const test = require('node:test');
const assert = require('node:assert/strict');
const U = require('../lib/ucReads');
const { createSourceAccess } = require('../lib/sourceAccess');

const SP = 'sp-token';
const PERSON = 'person-token';
const TABLE = 'main.sales.orders';
const reply = (status, body) => ({ ok: status < 400, status, text: async () => JSON.stringify(body), json: async () => body });

function workspace() {
  const tokens = [];
  const all = [];
  const dbFetch = async (host, token, path) => {
    all.push(token);
    // Inspire's own read here is the policy read. When a table is unreadable the check also reads the person's grants to say who may grant; that is not Inspire's read.
    if (path.includes('/policies/table/')) tokens.push(token);
    if (path.includes('/policies/table/')) return reply(200, {});
    if (path.includes('/unity-catalog/tables')) return reply(200, { full_name: TABLE, tables: [{ name: 'orders', columns: [{ name: 'a' }] }] });
    return reply(404, {});
  };
  return { dbFetch, tokens, all };
}
const REQ = { dbHost: 'https://ws.example', dbToken: SP, dbTokenKind: 'app', headers: { 'x-forwarded-access-token': PERSON } };

async function discoverTokens(appToken) {
  const { dbFetch, tokens } = workspace();
  const SA = createSourceAccess({ executeSql: async () => [], sqlResultToObjects: (r) => r, dbFetch, appToken, logger: { warn: () => {} } });
  await SA.sourceAccess({ ...REQ, dbToken: PERSON, dbTokenKind: 'person' }, 'wh1', [TABLE]);
  return tokens;
}

test('D-SL-10B must-keep: Discover source check reads the policies with the service principal, never the person', async () => {
  const tokens = await discoverTokens(async () => SP);
  assert.ok(tokens.length > 0);
  assert.deepEqual([...new Set(tokens)], [SP]);
});

test('D-SL-10B must-keep: the run-list read plan uses the service principal with a person token forwarded', async () => {
  const { dbFetch, all } = workspace();
  await U.runReadPlan(dbFetch, REQ, { tables: [TABLE] });
  assert.ok(all.length > 0);
  assert.deepEqual([...new Set(all)], [SP]);
});

test('D-SL-10B must-fail (planted: App-token provider returns the person token): the all-service-principal check catches it', async () => {
  const tokens = await discoverTokens(async () => PERSON);
  assert.throws(() => assert.deepEqual([...new Set(tokens)], [SP]), assert.AssertionError);
});
