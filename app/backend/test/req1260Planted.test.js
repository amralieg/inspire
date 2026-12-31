// REQ-1260 (High): the cold Build MVP preflight overlaps its stages, so wall time stays near the slowest call, not the sum.
// Must-keep: the real route with 300 ms per call finishes within six calls of wall time.
// Must-fail: the same route over a temp copy of the test harness whose calls are served one after another (no overlap) takes longer than that bar.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SUPPORT = path.join(__dirname, 'support');
const BACKEND = path.resolve(__dirname, '..');
const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01&result_table=main.inspire.churn_out';
const SOURCE = 'main.s.orders';
const LAT = 300;

function serialHarness() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req1260-'));
  let src = fs.readFileSync(path.join(SUPPORT, 'implementApp.js'), 'utf8')
    .split("require('../../").join(`require('${BACKEND}/`)
    .split("require('./").join(`require('${SUPPORT}/`)
    .split("require('express')").join(`require('${require.resolve('express', { paths: [BACKEND] })}')`);
  const wait = 'await new Promise((done) => setTimeout(done, ';
  const before = src;
  src = src.replace('if (state.fetchLatencyMs) ' + wait + 'state.fetchLatencyMs));', 'if (state.fetchLatencyMs) await globalThis.__serialCall(state.fetchLatencyMs);')
    .replace('if (state.sqlLatencyMs) ' + wait + 'state.sqlLatencyMs));', 'if (state.sqlLatencyMs) await globalThis.__serialCall(state.sqlLatencyMs);');
  assert.notEqual(src, before, 'the planted copy must differ from the real harness');
  const file = path.join(dir, 'implementApp.js');
  fs.writeFileSync(file, src);
  return { dir, file };
}

async function coldWall(harness) {
  const { makeApp, listen } = require(harness);
  const { app } = makeApp({ useCase: { id: 'N01-U01', use_case: 'Assess assets', primary_table: SOURCE, tables_involved: SOURCE }, tokenKind: 'app',
    forwardedToken: 'person-tok', readableTables: { tok: [SOURCE] }, sqlLatencyMs: LAT, fetchLatencyMs: LAT });
  const srv = await listen(app);
  try {
    const t = Date.now();
    const r = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}`);
    return { ms: Date.now() - t, status: r.status };
  } finally { await srv.close(); }
}

test('REQ-1260 must-keep: the real route overlaps its stages, cold wall time under six calls', async () => {
  const got = await coldWall(path.join(SUPPORT, 'implementApp.js'));
  assert.equal(got.status, 200);
  assert.ok(got.ms < LAT * 6, `took ${got.ms} ms`);
});

test('REQ-1260 must-fail: when every call is served one after another the cold preflight exceeds six calls', async () => {
  let chain = Promise.resolve();
  globalThis.__serialCall = (ms) => { const run = chain.then(() => new Promise((done) => setTimeout(done, ms))); chain = run; return run; };
  const { dir, file } = serialHarness();
  try {
    const got = await coldWall(file);
    assert.equal(got.status, 200);
    assert.ok(got.ms >= LAT * 6, `the serialised copy finished in ${got.ms} ms, so the bar would not catch a lost overlap`);
  } finally { delete globalThis.__serialCall; fs.rmSync(dir, { recursive: true, force: true }); }
});
