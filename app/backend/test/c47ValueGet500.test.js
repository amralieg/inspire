// C47-CUJ-C-F06: GET /api/inspire/value must keep the status of the failure it reports (503 for an unreadable launch record),
// not flatten every failure into a bare 500; a run with no ledger rows yet is 200 with an empty result.
const test = require('node:test');
const { HOST } = require('./support/testHost');
const assert = require('node:assert/strict');
const http = require('node:http');
const { startInspire } = require('./support/serverProcess');

const LEDGER = '`c`.`s`.`__inspire_value_ledger`';
const QUERY = 'inspire_database=c.s&warehouse_id=w1';
const state = { ledger: 'empty' };

function answer(sql) {
  if (/schemas_str, tables_str FROM/.test(sql)) return { columns: ['session_id', 'catalogs', 'schemas_str', 'tables_str'], rows: [['42', '', '', 'main.s.t']] };
  if (state.ledger === 'launch' && /SELECT launched_by FROM/.test(sql)) return { failed: 'the warehouse is starting up, retry later' };
  if (sql.includes(`FROM ${LEDGER}`)) {
    if (state.ledger === 'broken') return { failed: 'INTERNAL_ERROR: the warehouse hit a fault' };
    return { columns: ['part', 'use_case_id', 'kind', 'currency', 'unit', 'amount', 'measured'], rows: [] };
  }
  return { columns: ['x'], rows: [] };
}

let warehouse;
let inspire;
test.before(async () => {
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      const { columns, rows, failed } = answer(String((body ? JSON.parse(body) : {}).statement || ''));
      res.setHeader('Content-Type', 'application/json');
      if (failed) return res.end(JSON.stringify({ statement_id: 's', status: { state: 'FAILED', error: { message: failed } } }));
      res.end(JSON.stringify({ statement_id: 's', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: columns.map((name) => ({ name })) }, total_chunk_count: 1 }, result: { data_array: rows } }));
    });
  });
  await new Promise((resolve) => server.listen(0, HOST, resolve));
  warehouse = server;
  inspire = await startInspire({ DATABRICKS_HOST: `http://${HOST}:${server.address().port}`, DATABRICKS_TOKEN: 'test-token', NODE_ENV: 'test', INSPIRE_DATABASE: 'c.s', INSPIRE_WAREHOUSE_ID: 'w1' });
});
test.after(async () => {
  if (inspire) await inspire.stop();
  if (warehouse) await new Promise((resolve) => warehouse.close(resolve));
});

// A different run per test: an allowed run is remembered for a while, which would hide the launch record read.
const get = async (id) => {
  const resp = await fetch(`${inspire.url}/api/inspire/value?${QUERY}&session_id=${id}`, { headers: { 'x-forwarded-email': 'person@example.com', 'x-forwarded-access-token': 'person-token' } });
  return { status: resp.status, body: await resp.json() };
};

test('a run with no value rows yet answers 200 with an empty result', async () => {
  state.ledger = 'empty';
  const { status, body } = await get(42);
  assert.equal(status, 200, JSON.stringify(body));
  assert.deepEqual(body.use_cases, {});
});

test('C47-CUJ-C-F06: an unreadable launch record answers its own 503 with its message, not a bare 500', async () => {
  state.ledger = 'launch';
  const { status, body } = await get(43);
  assert.equal(status, 503, JSON.stringify(body));
  assert.match(body.error, /could not read the launch record of session 43/);
});

test('a true warehouse fault stays 500 and carries its message', async () => {
  state.ledger = 'broken';
  const { status, body } = await get(44);
  assert.equal(status, 500);
  assert.match(body.error, /warehouse hit a fault/);
});
