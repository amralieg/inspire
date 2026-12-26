// REQ-418 (c139g30): everything runs as the App's service principal; a source's row filter or column mask is the only thing that
// makes the per-user choice appear. Runs the real read plan and the real source-access policy read.
const test = require('node:test');
const assert = require('node:assert/strict');
const U = require('../lib/ucReads');
const { createSourceAccess } = require('../lib/sourceAccess');

const SP = 'sp-token';
const PERSON = 'person-token';
const TABLE = 'main.sales.orders';
const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(body), json: async () => body });

// Only the service principal may read; the person is refused on every path.
function workspace({ policy = {}, info = { full_name: TABLE } } = {}) {
  const calls = [];
  const dbFetch = async (host, token, path) => {
    calls.push(token);
    const denied = reply(403, { error_code: 'PERMISSION_DENIED', message: 'denied' });
    if (path.includes('/policies/table/')) return token === SP ? reply(200, policy) : denied;
    if (path.includes('/unity-catalog/tables/')) return token === SP ? reply(200, info) : denied;
    return reply(404, {});
  };
  return { dbFetch, calls };
}
const REQ = { dbHost: 'https://ws.example', dbToken: SP, dbTokenKind: 'app', headers: { 'x-forwarded-access-token': PERSON } };

test('REQ-418 must-keep: a run read check uses the service principal even when the person has no grant and a person token is forwarded', async () => {
  const { dbFetch, calls } = workspace();
  const reads = await U.runReadPlan(dbFetch, REQ, { tables: [TABLE] });
  assert.equal(reads.refusal, null, JSON.stringify(reads.refusal));
  assert.deepEqual([...new Set(calls)], [SP]);
});

test('REQ-418 must-fail: the same run with the person as the reader is refused, so a read that drifts to the person token is caught', async () => {
  const { dbFetch } = workspace();
  const asPerson = { ...REQ, dbToken: PERSON, headers: {} };
  const reads = await U.runReadPlan(dbFetch, asPerson, { tables: [TABLE] });
  assert.notEqual(reads.refusal === null && reads.skipped.length === 0, true, 'a person-token read must not look like a pass');
});

test('REQ-418 must-keep: only a row filter or a column mask marks a source as policied (the per-user choice trigger)', async () => {
  const policiedBy = async (info) => {
    const { dbFetch } = workspace({ info });
    const SA = createSourceAccess({ executeSql: async () => [], sqlResultToObjects: (r) => r, dbFetch, appToken: async () => SP, logger: { warn: () => {} } });
    return (await SA.sourceAccess({ ...REQ, headers: {} }, 'wh1', [TABLE])).policied;
  };
  assert.deepEqual(await policiedBy({ full_name: TABLE, row_filter: { function_name: 'main.sales.rf', input_column_names: ['region'] } }), [TABLE]);
  assert.deepEqual(await policiedBy({ full_name: TABLE, columns: [{ name: 'a', mask: { function_name: 'main.sales.m' } }] }), [TABLE]);
  assert.deepEqual(await policiedBy({ full_name: TABLE, columns: [{ name: 'a' }] }), []);
});
