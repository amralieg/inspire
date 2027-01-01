const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01&result_table=main.inspire.churn_out';
const SOURCE = 'main.s.orders';

test('REQ-1539: a preflight reads the identity of one token once, however many stages need it', async () => {
  const { app, fetches } = makeApp({ useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: SOURCE, tables_involved: SOURCE }, tokenKind: 'app',
    forwardedToken: 'person-tok', readableTables: { tok: [SOURCE] } });
  const srv = await listen(app);
  try {
    const r = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}`);
    assert.equal(r.status, 200);
    await r.json();
    const mine = fetches.filter((f) => f.path.endsWith('/scim/v2/Me'));
    const tokens = new Set(mine.map((f) => f.token));
    assert.equal(mine.length, tokens.size);
  } finally { await srv.close(); }
});

const cold = async (extra, table = 'main.inspire.churn_out') => {
  const { app, fetches } = makeApp({ useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: SOURCE, tables_involved: SOURCE }, tokenKind: 'app',
    forwardedToken: 'person-tok', readableTables: { tok: [SOURCE] }, ...extra });
  const srv = await listen(app);
  try {
    const t = Date.now();
    const r = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q.replace('main.inspire.churn_out', table)}&app_name=my-app`);
    assert.equal(r.status, 200);
    await r.json();
    return { ms: Date.now() - t, fetches };
  } finally { await srv.close(); }
};

test('REQ-1539: a preflight never reads the same workspace path twice with one token', async () => {
  const { fetches } = await cold({});
  const keys = fetches.filter((f) => !f.opts.method || f.opts.method === 'GET').map((f) => `${f.token} ${f.path}`);
  assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), []);
});

test('REQ-1539: a cold preflight with 300 ms per call finishes within three rounds of calls', async () => {
  const LAT = 300;
  const got = await cold({ sqlLatencyMs: LAT, fetchLatencyMs: LAT });
  assert.ok(got.ms < LAT * 3, `cold preflight took ${got.ms} ms with ${LAT} ms per call`);
});

test('REQ-1539: a cold preflight whose result schema is not created yet still finishes within three rounds of calls', async () => {
  const LAT = 300;
  const got = await cold({ sqlLatencyMs: LAT, fetchLatencyMs: LAT, access: [
    { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: 'amr@x' },
    { level: 'catalog', privilege: 'USE_CATALOG', principal: 'account users', mine: 'true', me: 'amr@x' },
  ] }, 'main._inspire_acme_n01_u01.churn_out');
  assert.ok(got.ms < LAT * 3, `cold preflight took ${got.ms} ms with ${LAT} ms per call`);
});
