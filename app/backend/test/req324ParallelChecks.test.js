// REQ-324: the Build button's access check runs the table probes and the policy reads together, so the wait is the slower of the two, not their sum.
// The must-fail loads a mutated copy of the real lib/sourceAccess.js that awaits them one after the other.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REAL = path.join(__dirname, '..', 'lib', 'sourceAccess.js');
const PARALLEL = 'const [probes, reads] = await Promise.all([probeTables(req, reader, warehouseId, tables), inPool(tables, POLICY_PARALLEL, (t) => abacRead(req, reader, t))]);';
const SERIAL = 'const probes = await probeTables(req, reader, warehouseId, tables); const reads = await inPool(tables, POLICY_PARALLEL, (t) => abacRead(req, reader, t));';
const reply = (status, body) => ({ ok: status < 400, status, text: async () => JSON.stringify(body) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TABLES = ['main.s.a', 'main.s.b'];

function factoryOf(mutate) {
  if (!mutate) return require(REAL).createSourceAccess;
  const src = fs.readFileSync(REAL, 'utf8');
  assert.ok(src.includes(PARALLEL), 'mutation site exists');
  const copy = path.join(path.dirname(REAL), '__req324_sourceAccess.js');
  fs.writeFileSync(copy, src.replace(PARALLEL, SERIAL));
  try { return require(copy).createSourceAccess; } finally { fs.rmSync(copy, { force: true }); delete require.cache[copy]; }
}

// Runs one access check whose probes and policy reads each take 80 ms; reports whether a probe and a policy read were ever in flight together.
async function overlapOf(createSourceAccess) {
  let sql = 0; let policy = 0; let together = false;
  const enter = () => { together = together || (sql > 0 && policy > 0); };
  const executeSql = async () => { sql++; enter(); await sleep(80); sql--; return []; };
  const dbFetch = async (host, token, p) => {
    if (!p.includes('/policies/table/')) return reply(404, {});
    policy++; enter(); await sleep(80); policy--; return reply(200, {});
  };
  const SA = createSourceAccess({ executeSql, sqlResultToObjects: (r) => r, dbFetch, appToken: async () => 'sp', logger: { warn: () => {} } });
  const out = await SA.sourceAccess({ dbHost: 'https://ws.example', dbToken: 'p', dbTokenKind: 'person', headers: { 'x-forwarded-access-token': 'p' } }, 'wh1', TABLES);
  return { together, out };
}

test('REQ-324 must-keep: the real access check runs probes and policy reads together', async () => {
  const { together, out } = await overlapOf(factoryOf(false));
  assert.equal(together, true, 'a probe and a policy read were in flight at the same time');
  assert.deepEqual(out.missing, []);
});

test('REQ-324 must-fail: a check that awaits probes then policy reads is caught as serial', async () => {
  const { together } = await overlapOf(factoryOf(true));
  assert.equal(together, false, 'the mutated copy never overlaps them, so the guard above would fail it');
});
