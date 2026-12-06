// REQ-BIG-01: the three screens a customer's 529-use-case run broke ("Inline byte limit exceeded ... 26214400 bytes") each recover on their own.
// Every read of a screen goes to a workspace whose INLINE answer is over the cap; the screen's real route must answer 200 with the rows read
// again as EXTERNAL_LINKS. The shared retry is lib/sqlStatements.js (runOnce); these tests prove each screen's own statements reach it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');
const S = require('./support/serverApp');
const { CAP } = require('./support/bigReadWire');

const ASK = { inspire_database: 'main.inspire', session_id: '42', use_case_id: 'N01-U01', warehouse_id: 'wh1' };
const QS = new URLSearchParams(ASK).toString();
const USE_CASE = { id: 'N01-U01', use_case: 'Predict churn', primary_table: 'main.sales.orders', tables_involved: 'main.sales.orders', analytics_technique: 'Anomaly Detection' };
const COLUMNS = ['order_id', 'region', 'country', 'amount'].map((column_name, i) => ({ column_name, data_type: column_name === 'amount' ? 'DOUBLE' : 'STRING', ordinal_position: i + 1 }));
const STATS = { records: '10000', d0: '5', n0: '0', d1: '10', n1: '0', d2: '9000', n2: '0', d3: '5', n3: '0', recent: '850' };
const statements = { 'information_schema.columns': { rows: COLUMNS, manifest: {} }, approx_count_distinct: { rows: [STATS], manifest: {} } };

async function screen(path, init, log) {
  const made = makeApp({ forwardedToken: 'person-tok', forwardedEmail: 'amr@x', useCase: USE_CASE, statements, bigRead: log });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}${path}`, init);
    return { status: resp.status, data: await resp.json(), made };
  } finally {
    await srv.close();
  }
}

// Every statement the screen submitted went INLINE first and was repeated as EXTERNAL_LINKS: none was answered by a retry-less path.
function assertRecovered(log, what) {
  assert.ok(log.length >= 2, `${what}: the screen read nothing`);
  const count = (sql, d) => log.filter((e) => e.sql === sql && e.disposition === d).length;
  for (const sql of new Set(log.map((e) => e.sql))) {
    assert.ok(count(sql, 'INLINE') > 0, `${what}: ${sql.slice(0, 80)}`);
    assert.equal(count(sql, 'EXTERNAL_LINKS'), count(sql, 'INLINE'), `${what}: every INLINE read of ${sql.slice(0, 80)} is read again as EXTERNAL_LINKS`);
  }
}

test('Value, Kinds of value: the Data groups read recovers from the inline cap (REQ-BIG-01)', async () => {
  const log = [];
  const got = await screen('/api/grouping/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ASK) }, log);
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(got.data.records, 10000, 'the rows came from the EXTERNAL_LINKS answer');
  assertRecovered(log, 'grouping profile');
});

test('MVP wizard, How to build: the build context, the table columns and the build history recover from the inline cap (REQ-BIG-01)', async () => {
  for (const path of ['context', 'columns&table=main.sales.orders', 'history']) {
    const log = [];
    const got = await screen(`/api/inspire/implement/${path.replace('&', '?' + QS + '&')}${path.includes('&') ? '' : `?${QS}`}`, {}, log);
    assert.equal(got.status, 200, `${path}: ${JSON.stringify(got.data)}`);
    assertRecovered(log, path);
  }
});

test('Review, next use cases: the use-case list read recovers from the inline cap (REQ-BIG-01)', async () => {
  S.reset({ listedUseCases: [{ session_id: '42', id: 'N01-U01', use_case: 'Predict churn', business_domain: 'Sales' }, { session_id: '42', id: 'N01-U02', use_case: 'Forecast demand', business_domain: 'Ops' }],
    sessionTableScopes: { 42: '' }, history: [], implementReadError: '' });
  await S.startServer();
  const dispositions = [];
  const base = global.fetch;
  global.fetch = async (url, opts = {}) => {
    const sent = String(opts.method).toUpperCase() === 'POST' && typeof opts.body === 'string' ? JSON.parse(opts.body) : {};
    // Only the list read is over the cap; the access checks of the route answer as in every other server test.
    if (new URL(String(url)).pathname === '/api/2.0/sql/statements' && /^SELECT \* EXCEPT .*__inspire_usecases/.test(sent.statement || '')) {
      const answered = await (await base(url, { ...opts, body: JSON.stringify({ ...sent, disposition: 'INLINE' }) })).json();
      if (sent.disposition === 'INLINE') {
        dispositions.push(['INLINE', sent.statement]);
        return { ok: true, status: 200, headers: new Map(), json: async () => ({ statement_id: 'big', status: { state: 'FAILED', error: { message: CAP } } }), text: async () => '' };
      }
      dispositions.push(['EXTERNAL_LINKS', sent.statement]);
      const rows = answered.result && answered.result.data_array;
      S.state.externalChunks = rows;
      return { ok: true, status: 200, headers: new Map(), json: async () => ({ ...answered, result: { external_links: [{ chunk_index: 0, external_link: 'https://store.example/chunk0' }] } }), text: async () => '' };
    }
    return base(url, opts);
  };
  try {
    const got = await S.request('GET', `/api/inspire/usecases?inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}&session_id=42`, { person: 'amr@example.com' });
    assert.equal(got.status, 200, got.text);
    assert.deepEqual(got.data.usecases.map((u) => u.id), ['N01-U01', 'N01-U02']);
    const list = dispositions.filter(([, sql]) => /__inspire_usecases/.test(sql));
    assert.deepEqual(list.map(([d]) => d), ['INLINE', 'EXTERNAL_LINKS']);
  } finally {
    global.fetch = base;
    S.state.externalChunks = null;
    await S.stopServer();
  }
});
