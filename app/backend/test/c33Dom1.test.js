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

test('A1: a 36-table chunk the model cannot answer inside the request budget is asked again in halves until all 215 tables are placed', async () => {
  const { askDomains } = await import('../../frontend/src/lib/domainsAsk.js');
  const tables = Array.from({ length: 215 }, (_, i) => ({ name: `c.s${i % 5}.t${i}`, comment: '' }));
  const sizes = [];
  // the model needs 4 ms per table; the budget of one request is 100 ms, so 36 tables overrun it and 18 fit (live: 36 tables outlast the 45 s budget)
  const deps = { chatModel: async (_req, msgs) => {
    const ids = msgs[1].content.split('\n').slice(3).map((l) => l.split(' | ')[0]);
    await new Promise((r) => setTimeout(r, 4 * ids.length));
    const content = JSON.stringify({ domains: [{ name: 'Sales', closest: 'Sales', subdomains: [{ name: 'Order Lines', tables: ids }] }] });
    return { endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content } }] } } };
  } };
  const post = async (_route, body) => { sizes.push(body.tables.length); return propose(deps, { body: { ...body, budget_ms: 100 } }); };
  const placed = [];
  for (let i = 0; i < tables.length; i += 36) {
    const got = await askDomains(post, '/x', { business_name: 'Example Co', tables: tables.slice(i, i + 36) });
    placed.push(...got.domains.flatMap((d) => d.tables));
  }
  assert.ok(sizes.includes(36) && sizes.includes(18), `a 36-table request ran out of budget and its halves were asked: ${sizes}`);
  assert.deepEqual([...placed].sort(), tables.map((t) => t.name).sort());
});
