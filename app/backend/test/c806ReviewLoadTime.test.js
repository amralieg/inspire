// REQ-806 (C94-806-LOAD-SLOW): the Review page of a 600 use case run loads inside its budget. The server reads the run (results_json of ~12 MB) and the
// use case rows, and answers each in well under the 3000 ms bar; before the fix the disclaimer strip alone took ~50 s (a quadratic regex on long text).
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { HOST } = require('./support/testHost');
const { startInspire } = require('./support/serverProcess');
const { stripDisclaimerDeep } = require('../stripAiDisclaimer');

const pad = (n, unit) => unit.repeat(Math.ceil(n / unit.length)).slice(0, n);
const ucs = Array.from({ length: 600 }, (_, i) => ({
  No: `P${String(Math.floor(i / 20) + 1).padStart(2, '0')}-U${String((i % 20) + 1).padStart(2, '0')}`, Name: `Use case ${i + 1}`, 'Business Domain': `Domain ${Math.floor(i / 20) + 1}`,
  Statement: pad(300, 'stmt '), Solution: pad(600, 'sol '), SQL: pad(6000, 'select 1 '), 'Technical Design': pad(8000, 'design '), genie_instruction: pad(4000, 'gi '),
}));
const results = JSON.stringify({ title: 't', business_name: 'b', domains: Array.from({ length: 30 }, (_, d) => ({ domain_name: `Domain ${d + 1}`, use_cases: ucs.slice(d * 20, d * 20 + 20) })) });
const ucRows = ucs.map((u) => ({ session_id: '806000600806', id: u.No, use_case: u.Name, statement: u.Statement, business_domain: u['Business Domain'], genie_instruction: u.genie_instruction, high_level_design: u['Technical Design'] }));
const cols = Object.keys(ucRows[0]);
const SERVER_MS = 3000;
const RESULTS_MAX_BYTES = results.length * 1.05;

let warehouse;
let inspire;
test.before(async () => {
  warehouse = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      const sql = String((body ? JSON.parse(body) : {}).statement || '');
      let columns = ['x'];
      let rows = [];
      if (/results_json, completed_on/.test(sql)) { columns = ['results_json', 'completed_on', 'session_id', 'generation_path']; rows = [[results, '2026-12-01', '806000600806', '']]; }
      else if (/SELECT results_json FROM/.test(sql)) { columns = ['results_json']; rows = [[results]]; }
      else if (/SELECT high_level_design, genie_instruction FROM/.test(sql)) { const r = ucRows.find((u) => sql.includes(`id = '${u.id}'`)); columns = ['high_level_design', 'genie_instruction']; rows = r ? [[r.high_level_design, r.genie_instruction]] : []; }
      else if (/__inspire_usecases/.test(sql) && /SELECT \*/.test(sql)) {
        // REQ-806: the read honours the column list it is given, so a summary read returns what it names and no more.
        const left = new Set(String((/EXCEPT \(([^)]*)\)/.exec(sql) || [])[1] || '').split(',').map((c) => c.trim()));
        const head = /SUBSTR\(genie_instruction, 1, (\d+)\) AS genie_instruction/.exec(sql);
        columns = cols.filter((c) => !left.has(c)).concat(head ? ['genie_instruction'] : []);
        rows = ucRows.map((r) => columns.map((c) => (c === 'genie_instruction' && head ? String(r[c]).slice(0, Number(head[1])) : String(r[c]))));
      }
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ statement_id: 's', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: columns.map((name) => ({ name })) }, total_chunk_count: 1 }, result: { data_array: rows } }));
    });
  });
  await new Promise((resolve) => warehouse.listen(0, HOST, resolve));
  inspire = await startInspire({ DATABRICKS_HOST: `http://${HOST}:${warehouse.address().port}`, DATABRICKS_TOKEN: 'test-token', NODE_ENV: 'test', INSPIRE_DATABASE: 'c.s', INSPIRE_WAREHOUSE_ID: 'w1' });
});
test.after(async () => {
  if (inspire) await inspire.stop();
  if (warehouse) await new Promise((resolve) => { warehouse.close(resolve); warehouse.closeAllConnections?.(); });
});

const timed = async (path) => {
  const t = Date.now();
  const resp = await fetch(`${inspire.url}/api/inspire/${path}?inspire_database=c.s&warehouse_id=w1&session_id=806000600806`, { headers: { 'x-forwarded-email': 'person@example.com', 'x-forwarded-access-token': 'person-token' } });
  const text = await resp.text();
  return { status: resp.status, ms: Date.now() - t, bytes: text.length, body: JSON.parse(text) };
};

test('REQ-806: /results of 600 use cases answers inside the bar, with a payload no larger than the stored run', async () => {
  const got = await timed('results');
  assert.equal(got.status, 200);
  assert.equal(got.body.results.domains.flatMap((d) => d.use_cases).length, 600, 'every use case is still returned (Show all 600 keeps working)');
  assert.ok(got.ms < SERVER_MS, `results took ${got.ms} ms (bar ${SERVER_MS})`);
  assert.ok(got.bytes < RESULTS_MAX_BYTES, `results payload ${got.bytes} bytes (stored ${results.length})`);
});

test('REQ-806: /usecases of 600 rows answers inside the bar', async () => {
  const got = await timed('usecases');
  assert.equal(got.status, 200);
  assert.equal(got.body.count, 600);
  assert.ok(got.ms < SERVER_MS, `usecases took ${got.ms} ms (bar ${SERVER_MS})`);
});

test('REQ-806: the disclaimer strip of long text with no sentence mark is linear, and still removes the agent marker sentence as before', () => {
  const long = { domains: [{ use_cases: [{ SQL: pad(200000, 'select 1 '), Note: 'Fine. The table is UNKNOWN_FROM_METADATA here. Done.' }] }] };
  const t = Date.now();
  const out = stripDisclaimerDeep(long);
  assert.ok(Date.now() - t < 500, `strip took ${Date.now() - t} ms`);
  assert.equal(out.domains[0].use_cases[0].Note, 'Fine.Done.');
});

// REQ-806 (fix806r): the two reads travel gzip-compressed, so the bytes on the wire stay far below the stored run, and the body is the same JSON.
const wire = async (path, encoding) => {
  const t = Date.now();
  const resp = await new Promise((resolve, reject) => {
    http.get(`${inspire.url}/api/inspire/${path}?inspire_database=c.s&warehouse_id=w1&session_id=806000600806`, { headers: { 'accept-encoding': encoding, 'x-forwarded-email': 'person@example.com', 'x-forwarded-access-token': 'person-token' } }, (r) => {
      const chunks = [];
      r.on('data', (c) => chunks.push(c));
      r.on('end', () => resolve({ headers: r.headers, raw: Buffer.concat(chunks) }));
    }).on('error', reject);
  });
  return { ...resp, ms: Date.now() - t };
};
const WIRE_MAX_BYTES = 2 * 1024 * 1024;

for (const path of ['results', 'usecases']) {
  test(`REQ-806: /${path} of 600 use cases goes out gzip-compressed (wire bytes bounded) and decodes to the same JSON`, async () => {
    const zipped = await wire(path, 'gzip');
    assert.equal(zipped.headers['content-encoding'], 'gzip');
    assert.ok(zipped.raw.length < WIRE_MAX_BYTES, `${path} wire bytes ${zipped.raw.length} (max ${WIRE_MAX_BYTES})`);
    assert.ok(zipped.ms < SERVER_MS, `${path} took ${zipped.ms} ms (bar ${SERVER_MS})`);
    const plain = await wire(path, 'identity');
    assert.equal(plain.headers['content-encoding'], undefined, 'a caller that does not accept gzip gets plain JSON');
    assert.deepEqual(JSON.parse(require('zlib').gunzipSync(zipped.raw)), JSON.parse(plain.raw.toString()));
  });
}

// REQ-806 (fix806u): the first Review read is a summary: SQL, high_level_design and genie_instruction bodies stay out (a short head stays for the favorite key and the instruction flags);
// the bodies of one use case load when its row is opened.
const bytesOf = async (path, extra = '') => {
  const resp = await fetch(`${inspire.url}/api/inspire/${path}?inspire_database=c.s&warehouse_id=w1&session_id=806000600806${extra}`, { headers: { 'accept-encoding': 'identity', 'x-forwarded-email': 'person@example.com', 'x-forwarded-access-token': 'person-token' } });
  const text = await resp.text();
  return { status: resp.status, bytes: text.length, body: JSON.parse(text) };
};
const SUMMARY_MAX_SHARE = 0.25;

test('REQ-806: /results?view=summary carries no long body, a fraction of the stored run, with every use case and the head of SQL kept', async () => {
  const full = await bytesOf('results');
  const got = await bytesOf('results', '&view=summary');
  const list = got.body.results.domains.flatMap((d) => d.use_cases);
  assert.equal(list.length, 600, 'every use case is still listed');
  assert.ok(got.bytes < full.bytes * SUMMARY_MAX_SHARE, `summary ${got.bytes} bytes of ${full.bytes}`);
  assert.ok(list.every((u) => u._summary === true && !('Technical Design' in u) && u.SQL.length <= 120 && u.genie_instruction.length <= 121));
  assert.equal(list[0].SQL, ucs[0].SQL.slice(0, 120), 'the favorite key reads the same first 120 characters');
  assert.deepEqual(list.map((u) => [u.No, u.Name, u['Business Domain']]), ucs.map((u) => [u.No, u.Name, u['Business Domain']]));
  assert.ok(list.every((u) => u.Statement.trim().length > 0), 'the statement stays');
});

test('REQ-806: /usecases?view=summary reads no high_level_design and a head of genie_instruction, and answers inside the bar', async () => {
  const full = await bytesOf('usecases');
  const t = Date.now();
  const got = await bytesOf('usecases', '&view=summary');
  assert.ok(Date.now() - t < SERVER_MS);
  assert.equal(got.body.count, 600);
  assert.ok(got.bytes < full.bytes * SUMMARY_MAX_SHARE, `summary ${got.bytes} bytes of ${full.bytes}`);
  assert.ok(got.body.usecases.every((r) => r._summary === true && !r.high_level_design && r['Technical Design'] === '' && r.genie_instruction.length === 121));
});

test('REQ-806: /usecase-detail returns the long bodies of one use case for the row that was opened', async () => {
  const got = await bytesOf('usecase-detail', `&id=${ucs[41].No}`);
  assert.equal(got.status, 200);
  assert.deepEqual(got.body, { id: ucs[41].No, SQL: ucs[41].SQL, 'Technical Design': ucs[41]['Technical Design'], genie_instruction: ucs[41].genie_instruction });
});
