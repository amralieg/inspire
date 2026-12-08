'use strict';
// REQ-803 R5 (classify latency): the schemata and tables reads of a catalog start together, the endpoint list is read once per request,
// a pick of schemas reads only those schemas' information_schema rows, and the answer is what it was.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');
const { classifyScope } = require('../lib/scopeClassify');

test.after(() => S.stopServer());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CATALOGS = [{ catalog_name: 'main', comment: 'Core' }, { catalog_name: 'misc', comment: '' }];
const TABLES = { main: { sales: ['orders', 'job_log'], audit: ['a1'], stuff: ['thing'] }, misc: { x: ['m1', 'm2'] } };
const VERDICT = { sales: 'b', audit: 't', stuff: '?', x: 'b', orders: 'p|m', job_log: 'p|t', a1: 'p|m', thing: 'p|m', m1: 'p|r', m2: 'p|t' };
const inList = (sql) => (/ IN \(([^)]*)\)/.exec(sql) || [])[1];
function rowsFor(sql) {
  if (/information_schema\.catalogs/i.test(sql)) return CATALOGS;
  const cat = (/`?(\w+)`?\.information_schema\.(schemata|tables)/i.exec(sql) || [])[1];
  const only = inList(sql);
  const schemas = Object.keys(TABLES[cat] || {}).filter((s) => !only || only.includes(`'${s}'`));
  if (/information_schema\.schemata/i.test(sql)) return schemas.map((s) => ({ catalog_name: cat, schema_name: s, comment: '' }));
  if (/information_schema\.tables/i.test(sql)) return schemas.flatMap((s) => TABLES[cat][s].map((n) => ({ table_catalog: cat, table_schema: s, table_name: n, table_type: 'MANAGED', comment: '' })));
  return [];
}
const answer = (prompt) => [...String(prompt).matchAll(/^(\d+)\. (?:\S+\.)*([A-Za-z0-9_]+)/gm)].map(([, n, name]) => (VERDICT[name] ? `${n}|${VERDICT[name]}` : '')).filter(Boolean).join('\n');

// the same mocks as a route call: the picked schema 'main.sales'
let people = 0;
async function route(picks) { // a new person each call: the read cache is per person, so every call reads for itself
  S.reset();
  const sql = [];
  S.state.sqlHook = (q) => {
    if (!/information_schema/i.test(q)) return null;
    sql.push(q);
    const rows = rowsFor(q);
    const cols = rows.length ? Object.keys(rows[0]) : ['catalog_name'];
    return S.sqlResult(cols, rows.map((r) => cols.map((c) => r[c])));
  };
  S.state.modelReply = (body) => answer((body.messages || []).map((m) => (typeof m.content === 'string' ? m.content : '')).join('\n'));
  const got = await S.request('POST', '/api/inspire/scope/classify', { person: `r5-${(people += 1)}@example.com`, body: { warehouse_id: S.APP_WAREHOUSE, picks, chosen: true } });
  assert.equal(got.status, 200, got.text);
  return { got, sql, listings: S.state.calls.filter((c) => c.path === '/api/2.0/serving-endpoints').length };
}

test('R5 (b): the serving endpoints are listed once per classify request', async () => {
  const { got, listings } = await route(['main.sales']);
  assert.equal(got.data.partial, false);
  assert.equal(listings, 1);
});

test('R5 (c): a pick of one schema reads only that schema from information_schema', async () => {
  const { sql } = await route(['main.sales']);
  const own = sql.filter((q) => /`?main`?\.information_schema\.(schemata|tables)/i.test(q));
  assert.equal(own.length, 2);
  for (const q of own) assert.equal(inList(q), "'sales'", q);
  assert.equal(sql.filter((q) => /misc/.test(q) && /information_schema\.(schemata|tables)/i.test(q)).length, 0);
});

test('R5: the system catalogs are read once, not twice', async () => {
  const { sql } = await route(['main.sales']);
  assert.equal(sql.filter((q) => /system\.information_schema\.catalogs/i.test(q)).length, 1);
});

test('R5 (d): the classification of the picked scope is unchanged (snapshot of the response)', async () => {
  const { got } = await route(['main.sales']);
  const flat = [];
  const walk = (nodes) => nodes.forEach((n) => { flat.push([n.fqn, n.in, n.reason, n.tables]); walk(n.children || []); });
  walk(got.data.catalogs);
  assert.deepEqual({ partial: got.data.partial, unreadable: got.data.unreadable, flat }, SNAPSHOT);
});

test('R5 (a): the independent calls start within 50 ms of each other (2 s model mock)', async () => {
  const starts = { reads: [], l2: [] };
  const deps = {
    query: async (sql) => {
      if (/\.(schemata|tables)\b/.test(sql) && /`main`/.test(sql)) starts.reads.push(Date.now());
      await sleep(100);
      return rowsFor(sql);
    },
    ask: async (prompt) => { if (/SCHEMAS of/.test(prompt)) starts.l2.push(Date.now()); await sleep(2000); return answer(prompt); },
    now: () => Date.now(),
  };
  const out = await classifyScope(deps, { budgetMs: 60000 });
  assert.equal(out.partial, false);
  assert.equal(starts.reads.length, 2);
  assert.ok(Math.abs(starts.reads[0] - starts.reads[1]) < 50, `schemata and tables reads started ${starts.reads[1] - starts.reads[0]} ms apart`);
  assert.equal(starts.l2.length, 2, 'one schema call per kept catalog');
  assert.ok(Math.abs(starts.l2[0] - starts.l2[1]) < 50, `schema calls started ${starts.l2[1] - starts.l2[0]} ms apart`);
});
// the response of the base for these mocks (whole-catalog reads, three model calls, two endpoint lists)
const SNAPSHOT = { partial: false, unreadable: [], flat: [['main',true,'unsure, kept',2],['main.sales',true,'Business schema',2],['main.sales.orders',true,'Business table (master)',1],['main.sales.job_log',true,'Business table (transactional)',1],['misc',true,'unsure, kept',0]] };
