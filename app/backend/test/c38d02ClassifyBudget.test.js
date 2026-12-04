'use strict';
// d02_7 acceptance (RC7W-W1b-10, C36-W11-01, C36-W11-02, C36-W1b-01): a classify request ends inside its budget with a 2xx, two people
// classifying at once both get 2xx with their own results, and a whole-UC scope (286 catalogs) is classified in at most 2 requests.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const N = 286;
const names = Array.from({ length: N }, (_, i) => `cat${i}`);
const rowsFor = (sql) => {
  if (/information_schema\.catalogs/i.test(sql)) return names.map((n) => ({ catalog_name: n, comment: '' }));
  const cat = (/`(\w+)`\.information_schema\.(schemata|tables)/i.exec(sql) || [])[1];
  if (/GROUP BY catalog_name/i.test(sql)) return names.map((n) => ({ catalog_name: n, n: 1 }));
  if (/GROUP BY table_catalog/i.test(sql)) return names.map((n) => ({ table_catalog: n, n: 1 }));
  if (/information_schema\.schemata/i.test(sql)) return [{ catalog_name: cat, schema_name: 's', comment: '' }];
  if (/information_schema\.tables/i.test(sql)) return [{ table_catalog: cat, table_schema: 's', table_name: 't', table_type: 'MANAGED', comment: '' }];
  return [];
};
const hook = (sql) => {
  if (!/information_schema/i.test(sql)) return null;
  const rows = rowsFor(sql);
  const cols = rows.length ? Object.keys(rows[0]) : ['catalog_name'];
  return S.sqlResult(cols, rows.map((r) => cols.map((c) => r[c])));
};
const model = (body) => {
  const prompt = (body.messages || []).map((m) => (typeof m.content === 'string' ? m.content : '')).join('\n');
  const verdict = /CATALOGS:/.test(prompt) ? 'p|b' : /TABLES:/.test(prompt) ? 'p|m' : 'b';
  return [...prompt.matchAll(/^(\d+)\. /gm)].map(([, n]) => `${n}|${verdict}`).join('\n');
};
const classify = (person, body = {}) => S.request('POST', '/api/inspire/scope/classify', { person, body: { warehouse_id: S.APP_WAREHOUSE, ...body } });

test('RC7W-W1b-10: a classify request with a slow catalog listing answers 2xx within REQUEST_CAP_MS + 2 s with a partial result', async () => {
  S.reset();
  await S.startServer();
  S.state.sqlHook = hook;
  S.state.modelReply = model;
  const real = global.fetch;
  global.fetch = (url, opts = {}) => (/catalogs'?\s*$|information_schema\.catalogs/.test(String(opts.body || '')) ? new Promise((r) => setTimeout(r, 9000)).then(() => real(url, opts)) : real(url, opts));
  try {
    const started = Date.now();
    const got = await classify('slow@example.com', { budget_ms: 2000, catalogs: ['cat1', 'cat2'] });
    assert.ok(got.status >= 200 && got.status < 300, `${got.status} ${got.text}`);
    assert.ok(Date.now() - started <= 2000 + 2000, `took ${Date.now() - started} ms`);
    assert.equal(got.data.partial, true);
    assert.deepEqual(got.data.catalogs.map((c) => [c.fqn, c.pending]), [['cat1', true], ['cat2', true]]); // the client's pendingTops asks these again
  } finally { global.fetch = real; }
});

test('C36-W11-01: two concurrent classify requests by two people both answer 2xx with their own results', async () => {
  S.reset();
  S.state.sqlHook = hook;
  S.state.modelReply = model;
  const [a, b] = await Promise.all([classify('a@example.com', { catalogs: ['cat1'] }), classify('b@example.com', { catalogs: ['cat2'] })]);
  assert.equal(a.status, 200, a.text);
  assert.equal(b.status, 200, b.text);
  assert.deepEqual(a.data.catalogs.map((c) => c.name), ['cat1']);
  assert.deepEqual(b.data.catalogs.map((c) => c.name), ['cat2']);
});

test('C36-W11-02: 286 catalogs classify in at most 2 requests', async () => {
  S.reset();
  S.state.sqlHook = hook;
  S.state.modelReply = model;
  let requests = 0;
  let got;
  let picks = [];
  do {
    requests += 1;
    got = await classify('whole@example.com', picks.length ? { picks } : {});
    assert.equal(got.status, 200, got.text);
    picks = got.data.catalogs.filter((c) => c.pending).map((c) => c.fqn);
  } while (got.data.partial && requests < 5);
  assert.equal(got.data.catalogs.length, N);
  assert.equal(got.data.partial, false);
  assert.ok(requests <= 2, `${requests} requests`);
});
