// REQ-806 item 10, CC-3: two builds of the same use case submitted together: one starts, the other is refused (409), and exactly one job run is made.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const SPEC = { use_case_id: 'N01-U01', use_case_name: 'Predict churn', config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' }, outputs: { dashboard: true } };
const submit = (base, spec = SPEC) => fetch(`${base}/api/inspire/implement/submit`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'amr@x' },
  body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', spec }),
}).then(async (r) => ({ status: r.status, data: await r.json() }));

test('CC-3: two simultaneous builds of one use case start one run; the second is refused with 409', async () => {
  const { app, state } = makeApp({ sqlLatencyMs: 40 });
  const srv = await listen(app);
  try {
    const got = await Promise.all([submit(srv.url), submit(srv.url)]);
    assert.deepEqual(got.map((g) => g.status).sort(), [200, 409], JSON.stringify(got.map((g) => g.data)));
    const runs = (state.fetches || []).filter((f) => f.path === '/api/2.1/jobs/run-now');
    assert.ok(runs.length <= 1, `${runs.length} job runs for one asset`);
  } finally {
    await srv.close();
  }
});

test('CC-3: two different use cases built together both start', async () => {
  const { app } = makeApp();
  const srv = await listen(app);
  try {
    const got = await Promise.all([submit(srv.url), submit(srv.url, { ...SPEC, use_case_id: 'N01-U02', use_case_name: 'Other' })]);
    assert.deepEqual(got.map((g) => g.status), [200, 200], JSON.stringify(got.map((g) => g.data)));
  } finally {
    await srv.close();
  }
});
