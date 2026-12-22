// REQ-1293 (High): run-figures and value/answers answered 500 on a fresh session before __inspire_session existed.
// Must-fail: a temp copy of the real backend whose missing-table check is broken answers 500 for the same request.
// Must-keep: the real backend answers 200 with empty figures. The warehouse is a local stub; nothing is written into src.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { HOST } = require('./support/testHost');
const { startInspire } = require('./support/serverProcess');

const APP = path.resolve(__dirname, '..', '..');
const MISSING = (n) => `[TABLE_OR_VIEW_NOT_FOUND] The table or view \`c\`.\`s\`.\`${n}\` cannot be found. SQLSTATE: 42P01`;

function plantedCopy() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'req1293-'));
  const app = path.join(root, 'app');
  fs.mkdirSync(app);
  fs.cpSync(path.join(APP, 'backend'), path.join(app, 'backend'), { recursive: true, dereference: true, filter: (s) => !/[\\/]backend[\\/]test$/.test(s) });
  for (const d of ['agent', 'frontend', 'shared']) if (fs.existsSync(path.join(APP, d))) fs.symlinkSync(path.join(APP, d), path.join(app, d));
  const f = path.join(app, 'backend', 'lib', 'inspireFeedback.js');
  const src = fs.readFileSync(f, 'utf8');
  const broken = src + '\nmodule.exports.isMissingTableError = () => false; // planted: a missing table is never recognised\n';
  fs.writeFileSync(f, broken);
  return { root, server: path.join(app, 'backend', 'server.js') };
}

async function run(command) {
  const wh = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      const sql = String((body ? JSON.parse(body) : {}).statement || '');
      const m = /`c`\.`s`\.`(__inspire_[a-z_]+)`/.exec(sql);
      res.setHeader('Content-Type', 'application/json');
      if (m) return res.end(JSON.stringify({ statement_id: 's', status: { state: 'FAILED', error: { message: MISSING(m[1]) } } }));
      res.end(JSON.stringify({ statement_id: 's', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: [{ name: 'x' }] }, total_chunk_count: 1 }, result: { data_array: [] } }));
    });
  });
  await new Promise((r) => wh.listen(0, HOST, r));
  const inspire = await startInspire({ DATABRICKS_HOST: `http://${HOST}:${wh.address().port}`, DATABRICKS_TOKEN: 'test-token', NODE_ENV: 'test', INSPIRE_DATABASE: 'c.s', INSPIRE_WAREHOUSE_ID: 'w1' }, command ? { command } : {});
  try {
    const resp = await fetch(`${inspire.url}/api/inspire/run-figures?inspire_database=c.s&warehouse_id=w1&session_id=901`, { headers: { 'x-forwarded-email': 'person@example.com', 'x-forwarded-access-token': 'person-token' } });
    return { status: resp.status, body: await resp.json().catch(() => ({})) };
  } finally { await inspire.stop(); await new Promise((r) => wh.close(r)); }
}

test('REQ-1293 must-keep: the real backend answers run-figures 200 with empty figures on a fresh session', async () => {
  const got = await run();
  assert.equal(got.status, 200, JSON.stringify(got.body));
  assert.equal(got.body.total, 0);
});

test('REQ-1293 must-fail: a copy of the backend that does not recognise a missing table answers 500', async () => {
  const { root, server } = plantedCopy();
  try {
    const got = await run([process.execPath, server]);
    assert.notEqual(got.status, 200, 'the planted copy must not pass the fresh-session check');
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
