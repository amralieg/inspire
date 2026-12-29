const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./implementApp');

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

const grantsOf = (made, from) => [
  ...made.sqlCalls.slice(from.sql).filter((c) => /^\s*GRANT\b/i.test(String(c.sql))).map((c) => ({ what: c.sql, token: c.token })),
  ...made.fetches.slice(from.fetch).filter((f) => /^(PUT|PATCH|POST)$/i.test(String((f.opts && f.opts.method) || 'GET')) && /permissions|grant/i.test(f.path))
    .map((f) => ({ what: `${f.opts.method} ${f.path}`, token: f.token })),
];
const tokensOf = (made, from) => [...made.sqlCalls.slice(from.sql).map((c) => c.token), ...made.fetches.slice(from.fetch).map((f) => f.token)];

const STEP = { build: ['builds the MVP', submit], run: ['runs it', run] };

function standingScenario(name, people, runs) {
  test(`REQ-AUD-06 ${name}`, async () => {
    const made = makeApp({ history: HISTORY, forwardedToken: undefined, useCase: { id: 'N01-U01', use_case: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' } });
    const srv = await listen(made.app);
    try {
      for (const [who, kind] of people) {
        const [label, act] = STEP[kind];
        made.state.dbToken = TOKEN[who];
        const from = { sql: made.sqlCalls.length, fetch: made.fetches.length };
        const got = await act(srv.url);
        assert.equal(got.status, 200, `${who} ${label}: answers ${got.status}`);
        const others = Object.entries(TOKEN).filter(([p]) => p !== who).map(([, t]) => t);
        const used = tokensOf(made, from);
        assert.ok(used.includes(TOKEN[who]), `${who} ${label}: made no call with own token`);
        assert.deepEqual(used.filter((t) => others.includes(t)), [], `${who} ${label}: a call carried another person's token`);
        const grants = grantsOf(made, from);
        assert.deepEqual(grants.filter((g) => others.includes(g.token) || /GRANT\s+MANAGE/i.test(g.what)), [], `${who} ${label}: a foreign or MANAGE grant ran`);
      }
      assert.equal(made.fetches.filter((f) => f.path === '/api/2.1/jobs/run-now').length, runs);
    } finally {
      await srv.close();
    }
  });
}

module.exports = { standingScenario };
