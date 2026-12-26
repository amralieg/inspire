// REQ-AUD-06 (standing CUJ, must always hold): A installs and runs; A installs, B runs; B builds, C runs, all on one catalog.
// Three people (A, B, C), each with their own sign-in token, walk one use case in turn: A builds (installs the MVP), B starts a run of it,
// B builds a new version, C runs that. Every step answers 200 and carries only the acting person's token; no GRANT (SQL, or a permission
// write) is ever issued with another person's token, and none is a GRANT MANAGE. Single steps are asserted in sec02_at4_runs, c38d02PersonB,
// sec01_at1_build_no_manage and sec02_at1_person_reads; this test chains them.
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

// Every grant a step issued: GRANT statements, and writes to a permissions endpoint.
const grantsOf = (made, from) => [
  ...made.sqlCalls.slice(from.sql).filter((c) => /^\s*GRANT\b/i.test(String(c.sql))).map((c) => ({ what: c.sql, token: c.token })),
  ...made.fetches.slice(from.fetch).filter((f) => /^(PUT|PATCH|POST)$/i.test(String((f.opts && f.opts.method) || 'GET')) && /permissions|grant/i.test(f.path))
    .map((f) => ({ what: `${f.opts.method} ${f.path}`, token: f.token })),
];
const tokensOf = (made, from) => [...made.sqlCalls.slice(from.sql).map((c) => c.token), ...made.fetches.slice(from.fetch).map((f) => f.token)];

test('REQ-AUD-06: A builds, B runs then builds, C runs: each step is 200 and no grant carries another person\'s token', async () => {
  const made = makeApp({ history: HISTORY, forwardedToken: undefined, useCase: { id: 'N01-U01', use_case: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' } });
  const srv = await listen(made.app);
  const steps = [['A', 'A builds (installs the MVP)', submit], ['B', 'B starts a run', run], ['B', 'B builds the MVP', submit], ['C', 'C runs it', run]];
  try {
    for (const [who, label, act] of steps) {
      made.state.dbToken = TOKEN[who];
      const from = { sql: made.sqlCalls.length, fetch: made.fetches.length };
      const got = await act(srv.url);
      assert.equal(got.status, 200, `${label}: answers ${got.status}: ${JSON.stringify(got.data).slice(0, 300)}`);
      const others = Object.entries(TOKEN).filter(([p]) => p !== who).map(([, t]) => t);
      const used = tokensOf(made, from);
      assert.ok(used.includes(TOKEN[who]), `${label}: made no call with ${who}'s own token (${JSON.stringify([...new Set(used)])})`);
      assert.deepEqual(used.filter((t) => others.includes(t)), [], `${label}: a call carried another person's token`);
      const grants = grantsOf(made, from);
      assert.deepEqual(grants.filter((g) => others.includes(g.token)), [], `${label}: a grant ran with another person's token`);
      assert.deepEqual(grants.filter((g) => /GRANT\s+MANAGE/i.test(g.what)), [], `${label}: a GRANT MANAGE ran`);
    }
    assert.equal(made.fetches.filter((f) => f.path === '/api/2.1/jobs/run-now').length, 2, 'B and C each started one run');
  } finally {
    await srv.close();
  }
});

test('REQ-AUD-06: planted, a GRANT run with another person\'s token and a GRANT MANAGE are both caught by the walk\'s checks; a clean step is not', () => {
  const made = { sqlCalls: [{ sql: 'GRANT SELECT ON TABLE main.s.t TO x', token: TOKEN.A }, { sql: 'GRANT MANAGE ON TABLE main.s.t TO x', token: TOKEN.B }, { sql: 'SELECT 1', token: TOKEN.B }],
    fetches: [{ path: '/api/2.0/permissions/jobs/7', opts: { method: 'PUT' }, token: TOKEN.A }, { path: '/api/2.1/jobs/run-now', opts: { method: 'POST' }, token: TOKEN.B }] };
  const others = [TOKEN.B, TOKEN.C];
  const bad = grantsOf(made, { sql: 0, fetch: 0 }).filter((g) => others.includes(g.token));
  assert.equal(bad.length, 1, 'the manage grant under B\'s token is another person\'s grant when A acts');
  assert.ok(grantsOf(made, { sql: 0, fetch: 0 }).some((g) => /GRANT\s+MANAGE/i.test(g.what)), 'GRANT MANAGE is seen');
  assert.ok(tokensOf(made, { sql: 0, fetch: 0 }).some((t) => others.includes(t)), 'another person\'s token is seen');
  const clean = { sqlCalls: [{ sql: 'SELECT 1', token: TOKEN.A }], fetches: [{ path: '/api/2.1/jobs/run-now', opts: { method: 'POST' }, token: TOKEN.A }] };
  assert.deepEqual(grantsOf(clean, { sql: 0, fetch: 0 }), []);
  assert.deepEqual(tokensOf(clean, { sql: 0, fetch: 0 }).filter((t) => others.includes(t)), []);
});
