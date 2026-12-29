const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const TOKEN = { A: 'tok-person-a', B: 'tok-person-b', C: 'tok-person-c' };
const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01';
const SPEC = {
  use_case_id: 'N01-U01', use_case_name: 'Predict churn',
  config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' },
  outputs: { dashboard: true },
};
const HISTORY = [{ spec_version: 1, status: 'ready', use_case_id: 'N01-U01', job_id: 77, spec_json: JSON.stringify(SPEC), genie_widgets: null }];

const post = async (url, route, body) => {
  const resp = await fetch(url + route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: resp.status, data: await resp.json().catch(() => ({})) };
};
const submit = (url) => post(url, '/api/inspire/implement/submit', { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', spec: SPEC });
const run = (url) => post(url, `/api/inspire/implement/rerun?${Q}`, { overrides: {} });

test('REQ-AUD-06: A installs and A runs it, each step answers 200 and carries only A\'s own token, and the run starts one job', async () => {
  const made = makeApp({ history: HISTORY, forwardedToken: undefined, useCase: { id: 'N01-U01', use_case: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' } });
  const srv = await listen(made.app);
  try {
    for (const [label, act] of [['A builds (installs the MVP)', submit], ['A runs it', run]]) {
      made.state.dbToken = TOKEN.A;
      const from = { sql: made.sqlCalls.length, fetch: made.fetches.length };
      const got = await act(srv.url);
      assert.equal(got.status, 200, `${label}: answers ${got.status}: ${JSON.stringify(got.data).slice(0, 300)}`);
      const used = [...made.sqlCalls.slice(from.sql).map((c) => c.token), ...made.fetches.slice(from.fetch).map((f) => f.token)];
      assert.ok(used.includes(TOKEN.A), `${label}: made no call with A's own token`);
      assert.deepEqual(used.filter((t) => t === TOKEN.B || t === TOKEN.C), [], `${label}: a call carried another person's token`);
    }
    assert.equal(made.fetches.filter((f) => f.path === '/api/2.1/jobs/run-now').length, 1, 'A\'s run started one job');
  } finally {
    await srv.close();
  }
});
