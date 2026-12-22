// REQ-AUD-06 planted must-fail companion of req_aud06_three_person_cuj.test.js: the same per-step identity check, run once on the real code and once with a
// stub identity (the server is handed person A's token while person B acts). (standing CUJ, must always hold): A installs and runs; A installs, B runs; B builds, C runs, all on one catalog.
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


// The identity check of the CUJ: true when the step used only the acting person's token.
async function stepIsClean(who, actAs) {
  const made = makeApp({ history: HISTORY, forwardedToken: undefined, useCase: { id: 'N01-U01', use_case: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' } });
  const srv = await listen(made.app);
  try {
    made.state.dbToken = TOKEN[actAs];
    const from = { sql: made.sqlCalls.length, fetch: made.fetches.length };
    const got = await run(srv.url);
    const used = tokensOf(made, from);
    const others = Object.values(TOKEN).filter((t) => t !== TOKEN[who]);
    return got.status === 200 && used.includes(TOKEN[who]) && used.filter((t) => others.includes(t)).length === 0
      && grantsOf(made, from).every((g) => !others.includes(g.token));
  } finally {
    await srv.close();
  }
}
test('REQ-AUD-06 must-keep: B runs with B\'s own token on the real code', async () => {
  assert.equal(await stepIsClean('B', 'B'), true);
});
test('REQ-AUD-06 must-fail: the same check rejects a stub that runs B\'s step with A\'s token', async () => {
  assert.equal(await stepIsClean('B', 'A'), false);
});
