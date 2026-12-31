// REQ-1260 (G21): the Build MVP preflight answers fast on its first call. The live bar is 3000 ms on a real warehouse (scripts/live_walk/walk1260.mjs);
// here the real route runs with a per-call latency, so any stage run one after another instead of overlapping, or a SQL read added to the clean path, shows.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01&result_table=main.inspire.churn_out';
const SOURCE = 'main.s.orders';
const cold = async (extra) => {
  const { app, state, sqlCalls } = makeApp({ useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: SOURCE, tables_involved: SOURCE }, tokenKind: 'app',
    forwardedToken: 'person-tok', readableTables: { tok: [SOURCE] }, ...extra });
  const srv = await listen(app);
  try {
    const t = Date.now();
    const r = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}`);
    return { ms: Date.now() - t, status: r.status, data: await r.json(), state, sqlCalls };
  } finally { await srv.close(); }
};

test('REQ-1260: a cold preflight with 300 ms per call stays within six calls of wall time (stages overlap)', async () => {
  const LAT = 300;
  const got = await cold({ sqlLatencyMs: LAT, fetchLatencyMs: LAT });
  assert.equal(got.status, 200);
  assert.equal(got.data.checks.sources.ok, true);
  assert.ok(got.ms < LAT * 6, `cold preflight took ${got.ms} ms with ${LAT} ms per call`);
});

test('REQ-1260: a clean cold preflight never reads the session for the catalog scope', async () => {
  const got = await cold({});
  assert.equal(got.data.checks.sources.ok, true);
  assert.equal(got.state.sessionReads || 0, 0);
});

test('REQ-1260: the cold answer names a duration for every stage, so a call over the bar shows its critical path', async () => {
  const got = await cold({});
  for (const stage of ['use_case', 'build_history', 'identity', 'warehouse', 'output', 'sources']) assert.equal(typeof got.data.timings[stage], 'number', stage);
});

test('REQ-1260: with 1.0 s per statement and a 2.9 s build history, the cold preflight answers under 3000 ms', async () => {
  const got = await cold({ sqlLatencyFor: (sql) => (/inspire_implement/i.test(sql) && /select/i.test(sql) && !/limit 0/i.test(sql) ? 2900 : 1000) });
  assert.equal(got.status, 200);
  assert.equal(got.data.checks.sources.ok, true);
  assert.ok(got.ms < 3000, `cold preflight took ${got.ms} ms ${JSON.stringify(got.data.timings)} sql=${got.sqlCalls.map((c) => c.sql.replace(/\s+/g, " ").slice(0, 60)).join(" | ")}`);
});
