const test = require('node:test');
const { HOST } = require('./support/testHost'); // sync Q-C22-5
const assert = require('node:assert/strict');
const http = require('node:http');
const { startInspire } = require('./support/serverProcess');

const FIXTURE = require('../../frontend/test/ui/runSummary.json');
const SESSION = '`c`.`s`.`__inspire_session`';
const STEP = '`c`.`s`.`__inspire_step`';
const QUERY = 'inspire_database=c.s&warehouse_id=w1&session_id=42';
// c24: a run under a service principal's home has a UUID, not an email, in its output path.
const GEN = '/Workspace/Users/24987b09-1027-4afe-8aef-1f6c66d07383/inspire_output';
const SUMMARY = FIXTURE.results_json.executive_summary;

const STEP_ROWS = [
  ['1', 'Use Case Generation', 'Base', 'ended_success', JSON.stringify({
    prompt_name: 'BASE_USE_CASE_GEN_PROMPT', use_cases: [{ id: 'N01-U01', name: 'Predict churn', business_domain: 'Customer' }] })],
  ['2', 'Executive Readout', 'Building Executive Summary', 'ended_success', JSON.stringify({
    prompt_name: 'SUMMARY_GEN_PROMPT', entity_id: 'SUMMARY_GEN_PROMPT:Executive_Summary_English', response_chars: 40,
    rows: [{ Summary: '<p>Text the App must not read from a step row.</p>' }] })],
  ['3', 'Business Context', 'Business Context', 'ended_success', JSON.stringify({
    prompt_name: 'BUSINESS_CONTEXT_WORKER_PROMPT', json: { business_context: 'Acme bakes bread in 40 shops. UNKNOWN_FROM_METADATA covers the rest.' } })],
];

const asText = (v) => (typeof v === 'string' ? v : JSON.stringify(v));

function fakeWarehouse() {
  const state = { statements: [], session: null, completed: null, delayMs: 0, inflight: 0, maxInflight: 0 };
  const answer = (sql) => {
    // SEC-02: the session check reads the scope row (one readable table) and probes the table with the person's token.
    if (/schemas_str, tables_str FROM/.test(sql)) return { columns: ['session_id', 'catalogs', 'schemas_str', 'tables_str'], rows: ((/session_id (?:=|IN) \(?([\d, ]+)\)?/.exec(sql) || [])[1] || '').split(',').map((x) => x.trim()).filter(Boolean).map((id) => [id, '', '', 'main.s.t']) };
    if (sql.startsWith('SELECT results_json, completed_on, session_id')) {
      if (state.denied) return { failed: state.denied };
      const columns = ['results_json', 'completed_on', 'session_id', 'generation_path'];
      if (state.pending) return { columns, rows: [[asText(state.pending), null, '42', GEN]] };
      return { columns, rows: state.completed ? [[asText(state.completed), '2026-10-31T10:00:00Z', '42', GEN]] : [] };
    }
    if (sql.startsWith(`SELECT results_json FROM ${SESSION}`)) {
      return { columns: ['results_json'], rows: state.session ? [[asText(state.session)]] : [] };
    }
    if (sql.includes(STEP)) return { columns: ['step_id', 'stage_name', 'step_name', 'status', 'result_json'], rows: STEP_ROWS };
    if (sql.startsWith('SELECT session_id, processing_status')) {
      return { columns: ['session_id', 'business_name', 'business_runs', 'business_rank', 'completed_percent'], rows: state.runs || [] };
    }
    return { columns: ['x'], rows: [] };
  };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', async () => {
      const sent = body ? JSON.parse(body) : {};
      state.statements.push(sent);
      const { columns, rows, failed } = answer(String(sent.statement || ''));
      res.setHeader('Content-Type', 'application/json');
      state.maxInflight = Math.max(state.maxInflight, ++state.inflight);
      await new Promise((r) => setTimeout(r, state.delayMs));
      state.inflight -= 1;
      if (failed) {
        res.end(JSON.stringify({ statement_id: `s${state.statements.length}`, status: { state: 'FAILED', error: { message: failed } } }));
        return;
      }
      res.end(JSON.stringify({ statement_id: `s${state.statements.length}`, status: { state: 'SUCCEEDED' },
        manifest: { schema: { columns: columns.map((name) => ({ name })) }, total_chunk_count: 1 }, result: { data_array: rows } }));
    });
  });
  return new Promise((resolve) => server.listen(0, HOST, () => resolve({ server, state, url: `http://${HOST}:${server.address().port}` })));
}

async function startApp(warehouseUrl) {
  const inspire = await startInspire({ DATABRICKS_HOST: warehouseUrl, DATABRICKS_TOKEN: 'test-token', NODE_ENV: 'test' });
  return {
    get: async (route) => {
      const resp = await fetch(`${inspire.url}${route}`, { headers: { 'x-forwarded-email': 'person@example.com', 'x-forwarded-access-token': 'person-token' } });
      return { status: resp.status, body: await resp.json() };
    },
    url: inspire.url,
    stop: inspire.stop,
  };
}

let warehouse;
let app;
test.before(async () => {
  warehouse = await fakeWarehouse();
  app = await startApp(warehouse.url);
});
test.after(async () => {
  if (app) await app.stop();
  if (warehouse) await new Promise((resolve) => warehouse.server.close(resolve));
});

const reset = (session, completed, { pending = null, denied = '' } = {}) => {
  warehouse.state.statements.length = 0;
  warehouse.state.session = session;
  warehouse.state.completed = completed;
  warehouse.state.pending = pending;
  warehouse.state.denied = denied;
};
// SEC-02: the session check (the scope row and the LIMIT 0 probe of its table) is not part of the read being counted.
// c36 (REQ-581): nor is the separate pending_artifacts read (its own statement, so a table without that column still answers).
const statements = () => warehouse.state.statements.map((s) => s.statement).filter((sql) => !/schemas_str, tables_str FROM|LIMIT 0\s*$|^\s*SELECT pending_artifacts FROM/.test(sql));

test('GET /api/inspire/results answers the summary results_json holds, from that one read', async () => {
  reset(null, { domains: [], title: 'Acme Use Cases Catalog', ...FIXTURE.results_json });
  const { status, body } = await app.get(`/api/inspire/results?${QUERY}`);
  assert.equal(status, 200);
  assert.equal(body.results.executive_summary, SUMMARY);
  assert.equal(body.results.title, 'Acme Use Cases Catalog');
  assert.equal(body.generation_path, GEN, 'the run answers its own output path, so the docs folder does not wait for the runs list');
  assert.equal(statements().length, 1, 'no second read for a summary');
  assert.equal(statements().some((sql) => sql.includes(STEP)), false);
});

test('GET /api/inspire/results answers a 19-digit session id the agent wrote as a JSON number byte for byte', async () => {
  const sid = '2222222222222222222';
  reset(null, `{"_source_session_id": ${sid}, "domains": [], "executive_summary": "Text"}`);
  const results = await app.get(`/api/inspire/results?${QUERY}`);
  assert.equal(results.status, 200);
  assert.equal(results.body.results._source_session_id, sid);
});

test('GET /api/inspire/results says whether the Inspire Database has the run, keeps an unfinished run unfinished, and answers 403 when the sign-in cannot read it', async () => {
  reset(null, null);
  const none = await app.get(`/api/inspire/results?${QUERY}`);
  assert.equal(none.status, 200);
  assert.deepEqual([none.body.results, none.body.found], [null, false], 'no row means no such run');
  assert.ok(statements()[0].endsWith('WHERE session_id = 42 LIMIT 1'), 'the run is looked up finished or not');
  reset(null, null, { pending: { executive_summary: 'Early summary', domains: [] } });
  const pending = await app.get(`/api/inspire/results?${QUERY}`);
  assert.deepEqual([pending.status, pending.body.results, pending.body.found], [200, null, true], 'an unfinished run is there, with no final results yet');
  reset(null, { domains: [] });
  const done = await app.get(`/api/inspire/results?${QUERY}`);
  assert.deepEqual([done.body.found, Array.isArray(done.body.results.domains)], [true, true]);
  reset(null, null, { denied: 'PERMISSION_DENIED: User does not have SELECT on Table `c`.`s`.`__inspire_session`.' });
  const denied = await app.get(`/api/inspire/results?${QUERY}`);
  assert.equal(denied.status, 403);
  assert.match(denied.body.error, /PERMISSION_DENIED/);
  reset(null, null, { denied: 'The SQL warehouse is stopped.' });
  const broken = await app.get(`/api/inspire/results?${QUERY}`);
  assert.equal(broken.status, 500, 'any other failure is not a missing permission');
  reset(null, null);
  const latest = await app.get('/api/inspire/results?inspire_database=c.s&warehouse_id=w1');
  // SEC-02: the newest finished runs are listed first and the newest one the person may see is read (was: LIMIT 1).
  assert.ok(statements()[0].includes("WHERE results_json IS NOT NULL AND completed_on IS NOT NULL AND COALESCE(LOWER(processing_status), '') <> 'failed' ORDER BY completed_on DESC LIMIT 20"),
    'with no run named, the newest run that finished without failing');
  assert.equal(latest.body.results, null);
});

test('GET /api/inspire/results answers an empty summary for results_json without one and never looks in the step rows', async () => {
  reset(null, { ailogs_check: { passed: 8 }, discovery_type: 'Standard' });
  const { status, body } = await app.get(`/api/inspire/results?${QUERY}`);
  assert.equal(status, 200);
  assert.equal(body.results.executive_summary, '');
  assert.deepEqual(statements().filter((sql) => sql.includes(STEP)), []);
});

test('GET /api/inspire/results never returns an agent marker in customer text (RC11J-W3-01)', async () => {
  const dirty = "[ASSUMPTION: inferred from the business name only] Near-term priorities include reporting. Additional priorities are UNKNOWN_FROM_METADATA due to limited input context.";
  reset(null, { executive_summary: 'ok', strategic_context: { priorities: [dirty] }, strategy_coverage: { priorities: [{ priority: dirty }] }, business_context: dirty });
  const { body } = await app.get(`/api/inspire/results?${QUERY}`);
  const text = JSON.stringify(body.results);
  assert.ok(!/UNKNOWN_FROM_METADATA|ASSUMPTION/i.test(text), text);
  assert.ok(text.includes('Near-term priorities include reporting.'));
});

test('GET /api/inspire/step-results answers the summary from the session results_json, not from the step rows', async () => {
  reset(FIXTURE.results_json, null);
  const { status, body } = await app.get(`/api/inspire/step-results?${QUERY}`);
  assert.equal(status, 200);
  assert.equal(body.results.executive_summary, SUMMARY);
  assert.equal(body.results._use_case_count, 1);
  assert.equal(body.results.title, undefined, 'a live preview names no title, so the page heads it with the run business name, never the business description (must-exclude)');
  assert.ok(!JSON.stringify(body.results).includes('UNKNOWN_FROM_METADATA'));
  const read = warehouse.state.statements.find((s) => String(s.statement).startsWith(`SELECT results_json FROM ${SESSION}`));
  assert.ok(read, 'the progressive route reads the session row');
  assert.deepEqual(read.parameters, [{ name: 'sid', value: '42', type: 'BIGINT' }]);
});

test('GET /api/inspire/sessions lists 20 runs, or up to 1,000 with all=1 for Start, and says when the database holds more', async () => {
  reset(null, null);
  warehouse.state.runs = Array.from({ length: 21 }, (_, i) => [String(100 + i), 'Acme', '21', String(i + 1), '100']);
  const base = '/api/inspire/sessions?inspire_database=c.s&warehouse_id=w1';
  const short = await app.get(base);
  assert.equal(short.status, 200, JSON.stringify(short.body));
  assert.deepEqual([short.body.sessions.length, short.body.truncated], [20, true]);
  assert.ok(statements()[0].endsWith('ORDER BY create_at DESC LIMIT 21'), statements()[0]);
  reset(null, null);
  const all = await app.get(`${base}&all=1`);
  assert.deepEqual([all.body.sessions.length, all.body.truncated], [21, false]);
  assert.ok(statements()[0].endsWith('ORDER BY create_at DESC LIMIT 1001'), statements()[0]);
  reset(null, null);
  const other = await app.get(`${base}&all=yes`);
  assert.equal(other.body.sessions.length, 20, 'only all=1 asks for the long list');
  warehouse.state.runs = [];
});

// RC6-SET-01: the Start list reads the use case figures while the visibility checks run, so the waits overlap instead of adding up.
test('GET /api/inspire/sessions reads the figures and the visibility scope at the same time', async () => {
  reset(null, null);
  warehouse.state.runs = [['100', 'Acme', '1', '1', '100']];
  warehouse.state.delayMs = 150;
  warehouse.state.maxInflight = 0;
  try {
    const got = await app.get('/api/inspire/sessions?inspire_database=c.s&warehouse_id=w1&all=1');
    assert.equal(got.status, 200, JSON.stringify(got.body));
    assert.ok(warehouse.state.maxInflight >= 2, `statements ran one after another (max in flight ${warehouse.state.maxInflight})`);
  } finally { warehouse.state.delayMs = 0; warehouse.state.runs = []; }
});

test('GET /api/inspire/step-results answers no summary while results_json has none, whatever the step rows say', async () => {
  for (const session of [{}, null]) {
    reset(session, null);
    const { status, body } = await app.get(`/api/inspire/step-results?${QUERY}`);
    assert.equal(status, 200);
    assert.equal(body.results.executive_summary, '', JSON.stringify(session));
  }
});

// REQ-806 (C75 fix806o): the Review of 600 use cases paints its first row from this answer. It goes out gzip'd (it was 327 KB of plain JSON).
const wire = (url) => new Promise((resolve, reject) => {
  http.get(url, { headers: { 'accept-encoding': 'gzip', 'x-forwarded-email': 'person@example.com', 'x-forwarded-access-token': 'person-token' } }, (resp) => {
    let bytes = 0;
    resp.on('data', (chunk) => { bytes += chunk.length; });
    resp.on('end', () => resolve({ status: resp.statusCode, encoding: resp.headers['content-encoding'] || '', bytes }));
  }).on('error', reject);
});
test('GET /api/inspire/results of 600 use cases goes out gzip\'d, at most a quarter of its plain JSON', async () => {
  const useCases = Array.from({ length: 600 }, (_, i) => ({ No: `N${Math.floor(i / 20) + 1}-U${(i % 20) + 1}`, 'Use Case Name': `Forecast demand for line ${i + 1}`,
    Statement: `Predict the weekly demand of product line ${i + 1} from orders, returns and promotions, so stock follows it.`, inspire_score: String(1 + (i % 9)) }));
  const domains = Array.from({ length: 30 }, (_, d) => ({ name: `Domain ${d + 1}`, use_cases: useCases.slice(d * 20, d * 20 + 20) }));
  reset(null, { domains, ...FIXTURE.results_json });
  const plain = JSON.stringify((await app.get(`/api/inspire/results?${QUERY}`)).body).length;
  const got = await wire(`${app.url}/api/inspire/results?${QUERY}`);
  assert.equal(got.status, 200);
  assert.equal(got.encoding, 'gzip', 'the answer is gzip\'d for a browser that accepts it');
  assert.ok(got.bytes * 4 <= plain, `${got.bytes} bytes on the wire for ${plain} bytes of JSON`);
});

// REQ-806 (C75 fix806o): the session check runs beside the results read, so the first row waits for one warehouse answer, not two in a row.
test('GET /api/inspire/results asks for the results while the session check is still out, and answers only after the check', async () => {
  reset(null, { domains: [], ...FIXTURE.results_json });
  warehouse.state.delayMs = 300;
  try {
    const t0 = Date.now();
    const got = await app.get(`/api/inspire/results?${QUERY}`);
    const took = Date.now() - t0;
    assert.equal(got.status, 200, JSON.stringify(got.body));
    const sent = warehouse.state.statements.map((s) => s.statement);
    const scope = sent.findIndex((sql) => /schemas_str, tables_str FROM/.test(sql));
    const read = sent.findIndex((sql) => sql.startsWith('SELECT results_json, completed_on, session_id'));
    assert.ok(scope >= 0 && read >= 0, 'the session check and the results read both ran');
    assert.ok(took < 2 * 300 - 100, `the results read waited for the session check (${took} ms for 300 ms reads)`);
  } finally { warehouse.state.delayMs = 0; }
});
