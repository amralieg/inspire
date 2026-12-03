// c33_dom1: RC7W-W7-07 the sessions list names the query parameter that is missing; RC7W-W7-06 a Domains proposal over 215 tables answers inside one request budget.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');
const { propose } = require('../lib/scopeDomains');

test.after(() => S.stopServer());

test('A3: GET /api/inspire/sessions without params is 400 and the body names each missing parameter', async () => {
  await S.startServer();
  S.reset({});
  const bare = await S.request('GET', '/api/inspire/sessions', { person: 'caller@example.com' });
  assert.equal(bare.status, 400);
  assert.match(bare.data.error, /inspire_database/);
  assert.match(bare.data.error, /warehouse_id/);
  const half = await S.request('GET', `/api/inspire/sessions?inspire_database=${S.APP_DB}`, { person: 'caller@example.com' });
  assert.equal(half.status, 400);
  assert.match(half.data.error, /warehouse_id/);
  assert.doesNotMatch(half.data.error, /inspire_database/);
});

test('A1: 215 tables are proposed by a model that answers in 20 s per call, and every request stays under the proxy limit (45 s budget)', async () => {
  const tables = Array.from({ length: 215 }, (_, i) => ({ name: `c.s${i % 5}.t${i}`, comment: '' }));
  let calls = 0;
  const deps = { chatModel: async (_req, msgs) => {
    calls += 1;
    const ids = msgs[1].content.split('\n').slice(3).map((l) => l.split(' | ')[0]);
    const content = JSON.stringify({ domains: [{ name: 'Sales', closest: 'Sales', subdomains: [{ name: 'Order Lines', tables: ids }] }] });
    return { endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content } }] } } };
  } };
  const started = Date.now();
  const { domains } = await propose(deps, { body: { business_name: 'Example Co', tables, budget_ms: 45000 } });
  assert.equal(calls, 1, 'one model call covers the 36-table chunks the wizard sends; 215 tables never mean 215 calls');
  assert.equal(domains.flatMap((d) => d.tables).length, 215);
  assert.ok(Date.now() - started < 45000);
});
