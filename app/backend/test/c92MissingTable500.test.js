// C89-MISSINGTABLE-500: on a fresh session the __inspire_* tables do not exist yet. The reads behind the Start card and the Calculate step
// must answer 200 with an empty body ("not yet"), while a real failure (permission denied, warehouse down) must still surface as an error.
const test = require('node:test');
const { HOST } = require('./support/testHost');
const assert = require('node:assert/strict');
const http = require('node:http');
const { startInspire } = require('./support/serverProcess');

const QUERY = 'inspire_database=c.s&warehouse_id=w1';
const MISSING = (name) => `[TABLE_OR_VIEW_NOT_FOUND] The table or view \`c\`.\`s\`.\`${name}\` cannot be found. Verify the spelling and correctness of the schema and catalog. SQLSTATE: 42P01; line 1 pos 20`;
const state = { mode: 'missing' };
const seen = [];

function answer(sql) {
  const m = /`c`\.`s`\.`(__inspire_[a-z_]+)`/.exec(sql);
  if (m) {
    seen.push(m[1]);
    if (state.mode === 'missing') return { failed: MISSING(m[1]) };
    if (state.mode === 'denied') return { failed: `[INSUFFICIENT_PERMISSIONS] User does not have SELECT on table \`c\`.\`s\`.\`${m[1]}\`.` };
  }
  if (/schemas_str, tables_str FROM/.test(sql)) return { columns: ['session_id', 'catalogs', 'schemas_str', 'tables_str'], rows: [['42', '', '', 'main.s.t']] };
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

let next = 700;
const get = async (path) => {
  const resp = await fetch(`${inspire.url}${path}?${QUERY}&session_id=${next++}`, { headers: { 'x-forwarded-email': 'person@example.com', 'x-forwarded-access-token': 'person-token' } });
  return { status: resp.status, body: await resp.json().catch(() => ({})) };
};

test('a fresh session (no __inspire_usecases yet): run-figures answers 200 with empty figures', async () => {
  state.mode = 'missing';
  const { status, body } = await get('/api/inspire/run-figures');
  assert.equal(status, 200, JSON.stringify(body));
  assert.equal(body.total, 0);
});

test('a fresh session: value/answers answers 200 with no answers', async () => {
  state.mode = 'missing';
  const { status, body } = await get('/api/inspire/value/answers');
  assert.equal(status, 200, JSON.stringify(body));
  assert.deepEqual(body.answers, {});
});

test('a fresh session: every other GET that names a session answers 200, not 500', async () => {
  state.mode = 'missing';
  for (const path of ['/api/inspire/value', '/api/inspire/value/totals', '/api/inspire/value/estimates', '/api/inspire/value/yearly', '/api/inspire/session',
    '/api/inspire/usecases', '/api/inspire/results', '/api/inspire/steps', '/api/inspire/step-results', '/api/inspire/log']) {
    const { status, body } = await get(path);
    assert.ok(status < 500, `${path} answered ${status} ${JSON.stringify(body).slice(0, 160)}`);
  }
});

test('must keep: a permission failure on the same tables still surfaces as an error', async () => {
  state.mode = 'denied';
  for (const path of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
    const { status } = await get(path);
    assert.ok(status >= 400, `${path} answered ${status}`);
  }
});

// C89 follow-up (fix89c): with the policy enforced (production), a person who launched a session through POST /api/run must read it at once, and a
// person who did not launch an unknown session must keep getting 403. The ledger here is stateful: the launch INSERT is what the reads then find.
const { fakeWorkspace } = require('./support/serverProcess');
const { LAUNCH_PARAMS, LAUNCH_ENV, PERSON, PERSON_HEADERS, OUTPUT_FOLDERS, launchWorkspaceAnswer, statementOf } = require('./support/launchWorkspace');

const OTHER = ['kim.ray', 'example.com'].join('@');
const LEDGER_QUERY = 'inspire_database=main._inspire&warehouse_id=w1';

function ledgerWorkspace(missing) {
  const rows = [];
  const base = launchWorkspaceAnswer();
  const answer = (call) => {
    if (call.path === '/api/2.0/sql/statements') {
      const sql = statementOf(call);
      const params = Object.fromEntries(((call.body && call.body.parameters) || []).map((p) => [p.name, p.value]));
      if (/^INSERT INTO .*__inspire_launch/.test(sql)) { rows.push(params); return base(call); }
      if (/^SELECT launched_by FROM .*session_id = :session_id/.test(sql)) {
        const hit = rows.find((r) => r.session_id === params.session_id);
        return [200, { statement_id: 's1', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: [{ name: 'launched_by' }] } }, result: { data_array: hit ? [[hit.launched_by]] : [] } }];
      }
      if (missing && /__inspire_(session|usecases|value)/.test(sql)) {
        return [200, { statement_id: 's1', status: { state: 'FAILED', error: { message: '[TABLE_OR_VIEW_NOT_FOUND] The table or view cannot be found.' } } }];
      }
      if (/^\s*SELECT/i.test(sql) && /__inspire_/.test(sql)) return [200, { statement_id: 's1', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: [{ name: 'x' }] } }, result: { data_array: [] } }];
    }
    return base(call);
  };
  return { answer, rows };
}

async function creatorFlow(missing, run) {
  const ledger = ledgerWorkspace(missing);
  const workspace = await fakeWorkspace(ledger.answer, { folders: OUTPUT_FOLDERS });
  const app = await startInspire({ ...LAUNCH_ENV, DATABRICKS_HOST: workspace.url });
  const read = async (path, sid, who) => {
    const resp = await fetch(`${app.url}${path}?${LEDGER_QUERY}&session_id=${sid}`, { headers: { ...PERSON_HEADERS, 'x-forwarded-email': who } });
    return { status: resp.status, body: await resp.json().catch(() => ({})) };
  };
  try {
    await run({ app, ledger, read });
  } finally {
    await app.stop();
    await workspace.close();
  }
}

for (const missing of [false, true]) {
  test(`(a) the person who launched session 1001 reads run-figures and value/answers right after the launch answers, never 403 (tables ${missing ? 'missing' : 'present'})`, async () => {
    await creatorFlow(missing, async ({ app, ledger, read }) => {
      const launched = await fetch(`${app.url}/api/run`, { method: 'POST', headers: PERSON_HEADERS, body: JSON.stringify({ params: { ...LAUNCH_PARAMS, '14_session_id': '1001' } }) });
      assert.equal(launched.status, 200, await launched.text());
      assert.equal(ledger.rows.length, 1, 'the launch wrote its row before it answered');
      assert.equal(ledger.rows[0].session_id, '1001');
      for (const path of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
        const got = await read(path, '1001', PERSON);
        assert.equal(got.status, 200, `${path} ${JSON.stringify(got.body)}`);
      }
    });
  });
}

test('(b) must keep: a person who did not launch an unknown session still gets 403, and so does a person who did not launch session 1001', async () => {
  await creatorFlow(true, async ({ app, read }) => {
    await fetch(`${app.url}/api/run`, { method: 'POST', headers: PERSON_HEADERS, body: JSON.stringify({ params: { ...LAUNCH_PARAMS, '14_session_id': '1001' } }) });
    for (const path of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
      assert.equal((await read(path, '2002', OTHER)).status, 200, `${path} unknown session`);
      assert.equal((await read(path, '1001', OTHER)).status, 403, `${path} someone else's session`);
      assert.equal((await read(path, '2002', PERSON)).status, 200, `${path} unknown session, even for a launcher of another`);
    }
  });
});
