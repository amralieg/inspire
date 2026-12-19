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
const flight = { now: 0, max: 0, delayMs: 0 }; // REQ-1389: statements in flight at once, and an optional warehouse round time
test.before(async () => {
  warehouse = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', async () => {
      const sql = String((body ? JSON.parse(body) : {}).statement || '');
      flight.now += 1; flight.max = Math.max(flight.max, flight.now);
      if (flight.delayMs) await new Promise((r) => setTimeout(r, flight.delayMs));
      flight.now -= 1;
      let columns = ['x'];
      let rows = [];
      if (/results_json, completed_on/.test(sql)) { columns = ['results_json', 'completed_on', 'session_id', 'generation_path']; rows = [[results, '2026-12-01', '806000600806', '']]; }
      else if (/__inspire_usecases/.test(sql) && /SELECT \*/.test(sql)) { columns = cols; rows = ucRows.map((r) => cols.map((c) => String(r[c]))); }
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

test('REQ-1389: /usecases reads the sessions\' Data Filters scope and the latest build scope in one round, not one after the other', async () => {
  flight.max = 0; flight.delayMs = 150;
  try {
    const got = await timed('usecases');
    assert.equal(got.status, 200);
    assert.equal(got.body.count, 600);
    assert.ok(flight.max >= 2, `the two scope reads overlap: at most ${flight.max} statement(s) in flight at once`);
  } finally { flight.delayMs = 0; }
});

test('REQ-1389: /usecases of one session reads its rows and both scopes in the same warehouse round (3 statements in flight, one round after the visibility check)', async () => {
  flight.max = 0; flight.delayMs = 150;
  try {
    const got = await timed('usecases');
    assert.equal(got.status, 200);
    assert.equal(got.body.count, 600);
    assert.ok(flight.max >= 3, `rows and the two scope reads overlap: at most ${flight.max} statement(s) in flight at once`);
  } finally { flight.delayMs = 0; }
});

test('REQ-806: the disclaimer strip of long text with no sentence mark is linear, and still removes the agent marker sentence as before', () => {
  const long = { domains: [{ use_cases: [{ SQL: pad(200000, 'select 1 '), Note: 'Fine. The table is UNKNOWN_FROM_METADATA here. Done.' }] }] };
  const t = Date.now();
  const out = stripDisclaimerDeep(long);
  assert.ok(Date.now() - t < 500, `strip took ${Date.now() - t} ms`);
  assert.equal(out.domains[0].use_cases[0].Note, 'Fine.Done.');
});

test('REQ-806: a marker sentence followed by a long tail with no sentence mark is linear too, and the marker sentence goes', () => {
  const tail = pad(200000, 'select 1 ');
  const spaces = { Note: 'Col is UNKNOWN_FROM_METADATA.' + ' '.repeat(100000) + 'Next' };
  const long = { domains: [{ use_cases: [{ SQL: 'Col is UNKNOWN_FROM_METADATA. ' + tail, Other: 'a.b ' + tail }] }] };
  const t = Date.now();
  const out = stripDisclaimerDeep(long);
  const outSpaces = stripDisclaimerDeep(spaces);
  assert.ok(Date.now() - t < 500, `strip took ${Date.now() - t} ms`);
  assert.equal(out.domains[0].use_cases[0].SQL, tail.trim());
  assert.equal(outSpaces.Note, 'Next');
});

test('REQ-806: a 20 KB whitespace run before a long marker sentence is linear (no whitespace rescans in the lookbehind)', () => {
  const text = 'a.' + ' '.repeat(20000) + 'b'.repeat(20000) + '. UNKNOWN_FROM_METADATA.';
  const t = Date.now();
  const out = stripDisclaimerDeep({ Note: text });
  assert.ok(Date.now() - t < 500, `strip took ${Date.now() - t} ms`);
  assert.equal(out.Note.includes('UNKNOWN'), false);
});

test('REQ-806: two marker sentences in a row both go, as before the fix', () => {
  const out = stripDisclaimerDeep({ Note: 'Col A is UNKNOWN_FROM_METADATA. Col B is UNKNOWN_FROM_METADATA. Keep this.' });
  assert.equal(out.Note, 'Keep this.');
});

test('REQ-806: a 100 KB whitespace run and a 20 KB tail after a marker are linear in the strip', () => {
  const t = Date.now();
  const ws = stripDisclaimerDeep({ Note: 'a.' + ' '.repeat(100000) + 'b'.repeat(20000) + '. UNKNOWN_FROM_METADATA. UNKNOWN_FROM_METADATA here.' });
  const tail = stripDisclaimerDeep({ Note: 'Keep. Col is UNKNOWN_FROM_METADATA ' + 'x '.repeat(10000) });
  assert.ok(Date.now() - t < 500, `strip took ${Date.now() - t} ms`);
  assert.equal(ws.Note.includes('UNKNOWN'), false);
  assert.equal(tail.Note, 'Keep.');
});

test('REQ-1389: the Review page starts the use case rows read with the results read, not after it', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../frontend/src/pages/ResultsPage.jsx'), 'utf8');
  const at = src.indexOf('// Try final results_json first');
  assert.ok(at > -1);
  assert.ok(src.slice(at - 700, at + 200).includes('/api/inspire/usecases?${q}'), 'the usecases request must be issued before the results request is awaited (one warehouse round, not two in turn)');
  assert.equal(src.slice(at + 200).includes('await apiFetch(`/api/inspire/usecases?${q}`)'), false, 'no use case read waits behind the results read');
});
