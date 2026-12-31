// REQ-440 (B3): a use case whose MVP measured money in the ledger is "measured" in the value totals, ahead of saved answers and estimates.
// Its amount is the measured yearly (the same builder GET /api/inspire/value/yearly uses).
const test = require('node:test');
const { HOST } = require('./support/testHost'); // sync Q-C22-5
const assert = require('node:assert/strict');
const http = require('node:http');
const { startInspire } = require('./support/serverProcess');

const ANSWER_COLUMNS = ['use_case_id', 'version', 'answers', 'yearly', 'saved_at', 'saved_by', 'note'];
const QUERY = 'inspire_database=c.s&warehouse_id=w1';
const SPEC = JSON.stringify({ use_case_name: 'App', config: { result_table: 'c.s.orders_out' } });

const saved = (id, amount) => [
  id, '1', JSON.stringify({ shape: 2, currency: 'USD', calculated: true }),
  JSON.stringify({ verb: 'REDUCE COST', calculated: true, estimated: false, currency: 'USD', total: { unit: 'USD', amount }, parts: [{ id: 'p', verb: 'REDUCE COST', amount }] }),
  '2026-11-21 10:00:00', 'p@example.com', '',
];
// 10,000 of money measured on 100 records, 10,000 eligible records over 73 days of data: 10,000 / 100 * 10,000 * 5 = 5,000,000 a year.
const stake = (id, amount) => [id, 'money', 'USD', null, String(amount), '1'];

function fakeWarehouse(state) {
  const answer = (sql, parameters) => {
    // SEC-02: the session check reads the scope row (one readable table) and probes the table with the person's token.
    if (/schemas_str, tables_str FROM/.test(sql)) return { columns: ['session_id', 'catalogs', 'schemas_str', 'tables_str'], rows: ((/session_id (?:=|IN) \(?([\d, ]+)\)?/.exec(sql) || [])[1] || '').split(',').map((x) => x.trim()).filter(Boolean).map((id) => [id, '', '', 'main.s.t']) };
    if (/SELECT session_id, table_scope FROM/.test(sql)) return { columns: ['session_id', 'table_scope'], rows: ((/IN \(([\d, ]+)\)/.exec(sql) || [])[1] || '').split(',').map((x) => [x.trim(), '{}']) };
    const bound = Object.fromEntries((parameters || []).map((p) => [p.name, p.value]));
    // The list form (`session_id IN (...)`) answers every listed session, each row led by its session_id.
    const m = /session_id IN \(([^)]*)\)/.exec(sql);
    if (m) {
      const listed = sql.includes('__inspire_value_answers') ? Object.values(bound).map(String) : m[1].split(',').map((x) => x.replace(/['\s]/g, ''));
      const per = (rowsOf) => listed.flatMap((sid) => rowsOf(sid).map((row) => [sid, ...row]));
      if (sql.includes('__inspire_value_ledger')) return { columns: ['session_id', 'part', 'use_case_id', 'kind', 'currency', 'unit', 'amount', 'measured'], rows: per((sid) => (state.ledgerBySession[sid] || []).map((r) => ['stake', ...r])) };
      if (sql.includes('__inspire_value_answers')) return { columns: ['session_id', ...ANSWER_COLUMNS], rows: per((sid) => state.answersBySession[sid] || []) };
      if (sql.includes('primary_table FROM')) return { columns: ['session_id', 'id', 'primary_table'], rows: per(() => state.useCases.map((id) => [id, 'c.s.orders'])) };
      if (sql.includes('business_domain')) return { columns: ['session_id', 'id', 'business_domain', 'value_estimate'], rows: per(() => state.useCases.map((id) => [id, 'D', null])) };
      if (sql.includes('ORDER BY spec_version')) return { columns: ['session_id', 'use_case_id', 'spec'], rows: per((sid) => state.useCases.map((id) => [id, (state.specBySession || {})[sid] || SPEC])) };
    }
    if (sql.includes('__inspire_value_ledger')) {
      const sid = (/session_id = '(\d+)'/.exec(sql) || [])[1];
      return { columns: ['part', 'use_case_id', 'kind', 'currency', 'unit', 'amount', 'measured'], rows: (state.ledgerBySession[sid] || []).map((r) => ['stake', ...r]) };
    }
    if (sql.includes('__inspire_value_answers')) {
      const sid = Object.values(bound)[0];
      return { columns: ANSWER_COLUMNS, rows: state.answersBySession[sid] || [] };
    }
    if ((sql.includes('ORDER BY create_at DESC') || sql.includes('business_rank'))) return { columns: ['session_id', 'business_name', 'create_at'], rows: state.sessions };
    if (sql.includes('processing_status')) return { columns: ['session_id', 'table_scope'], rows: [['42', '{}']] };
    if (sql.includes('primary_table FROM')) return { columns: ['id', 'primary_table'], rows: state.useCases.map((id) => [id, 'c.s.orders']) };
    if (sql.includes('SELECT id, business_domain')) return { columns: ['id', 'business_domain', 'value_estimate'], rows: state.useCases.map((id) => [id, 'D', null]) };
    if (sql.includes('PARTITION BY use_case_id ORDER BY spec_version')) return { columns: ['use_case_id', 'spec'], rows: state.useCases.map((id) => [id, SPEC]) };
    if (sql.includes('information_schema.tables WHERE table_name IN')) return { columns: ['table_schema', 'table_name'], rows: [['s', 'orders_out_summary'], ...(state.deniedSummary ? [['s', state.deniedSummary]] : []), ...(state.oldSummary ? [['s', state.oldSummary]] : []), ...(state.noKpiSummary ? [['s', state.noKpiSummary]] : [])] };
    // REQ-1177: a table that is named <result>_summary but is not a KPI summary (no kpi_baseline column) fails the read with an unresolved column
    if (state.noKpiSummary && sql.includes(`${state.noKpiSummary}\` WHERE use_case_id IN`)) return { broken: '[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column, variable, or function parameter with name `kpi_baseline` cannot be resolved. Did you mean one of the following? [`use_case_id`, `ai_checks`, `ai_config`, `ai_endpoint`, `run_tables`]. SQLSTATE: 42703; line 1 pos 87' };
    // opus800: a summary table the App lists in information_schema but may not SELECT (an MVP of another person's run) refuses the read
    if (state.deniedSummary && sql.includes(`${state.deniedSummary}\` WHERE use_case_id IN`)) return { denied: `[INSUFFICIENT_PERMISSIONS] Insufficient privileges: Principal 'app' does not have SELECT on Table 'c.s.${state.deniedSummary}'. SQLSTATE: 42501` };
    // REQ-138: a summary table of an older shape lists in information_schema but has no kpi_baseline column
    if (state.oldSummary && sql.includes(`${state.oldSummary}\` WHERE use_case_id IN`)) return { failed: { error_code: 'BAD_REQUEST', message: `[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column, variable, or function parameter with name \`kpi_baseline\` cannot be resolved. Did you mean one of the following? [\`use_case_id\`, \`ai_checks\`]. SQLSTATE: 42703; line 1 pos 87` } };
    if (sql.includes('_summary` WHERE use_case_id IN')) return { columns: ['t', 'use_case_id', 'kpi_baseline', 'records', 'kpi_name', 'kpi_direction'], rows: state.useCases.map((id) => ['c.s.orders_out', id, null, '100', 'cost', 'decrease']) };
    if (sql.includes('SELECT records, kpi_name')) return { columns: ['records', 'kpi_name', 'kpi_direction'], rows: [['100', 'cost', 'decrease']] };
    if (sql.includes('information_schema.columns')) return { columns: ['column_name', 'data_type', 'ordinal_position'], rows: [['order_date', 'DATE', '1']] };
    if (sql.includes('AS eligible')) return { columns: ['eligible', 'days'], rows: [['10000', '73']] };
    return { columns: ['x'], rows: [] };
  };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      const sent = body ? JSON.parse(body) : {};
      const parameters = (sent.parameters || []).map((p) => ({ name: p.name, value: p.value }));
      if (state.calls) state.calls.push(String(sent.statement || ''));
      const got = answer(String(sent.statement || ''), parameters);
      res.setHeader('Content-Type', 'application/json');
      if (got.failed) return res.end(JSON.stringify({ statement_id: 's', status: { state: 'FAILED', error: got.failed } }));
      if (got.denied) return res.end(JSON.stringify({ statement_id: 's', status: { state: 'FAILED', error: { error_code: 'PERMISSION_DENIED', message: got.denied } } }));
      if (got.broken) return res.end(JSON.stringify({ statement_id: 's', status: { state: 'FAILED', error: { error_code: 'BAD_REQUEST', message: got.broken } } }));
      const { columns, rows } = got;
      res.end(JSON.stringify({ statement_id: 's', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: columns.map((name) => ({ name })) }, total_chunk_count: 1 }, result: { data_array: rows } }));
    });
  });
  return new Promise((resolve) => server.listen(0, HOST, () => resolve({ server, url: `http://${HOST}:${server.address().port}` })));
}

const state = { answersBySession: {}, ledgerBySession: {}, sessions: [], useCases: [] };
let warehouse;
let inspire;
test.before(async () => {
  warehouse = await fakeWarehouse(state);
  inspire = await startInspire({ DATABRICKS_HOST: warehouse.url, DATABRICKS_TOKEN: 'test-token', NODE_ENV: 'test' });
});
test.after(async () => {
  if (inspire) await inspire.stop();
  if (warehouse) await new Promise((resolve) => warehouse.server.close(resolve));
});
const get = async (route) => {
  const resp = await fetch(`${inspire.url}${route}`, { headers: { 'x-forwarded-email': 'person@example.com', 'x-forwarded-access-token': 'person-token' } });
  const text = await resp.text();
  return { status: resp.status, text, body: JSON.parse(text) };
};
const set = (patch) => Object.assign(state, { answersBySession: {}, ledgerBySession: {}, sessions: [], useCases: [], deniedSummary: null, oldSummary: null, noKpiSummary: null, specBySession: {} }, patch);

test('a run: A measured 5M, B calculated 3.2M, C nothing', async () => {
  set({ useCases: ['A', 'B', 'C'], ledgerBySession: { 42: [stake('A', 10000)] }, answersBySession: { 42: [saved('B', 3200000)] } });
  const { status, body } = await get(`/api/inspire/value/totals?${QUERY}&session_id=42`);
  assert.equal(status, 200, JSON.stringify(body));
  assert.equal(body.use_cases.A.status, 'measured');
  assert.equal(body.use_cases.A.amount, 5000000);
  assert.equal(body.use_cases.A.currency, 'USD');
  assert.equal(body.use_cases.A.verb, 'REDUCE COST');
  assert.equal(body.use_cases.B.status, 'calculated');
  assert.notEqual(body.use_cases.C.status, 'measured');
  const usd = body.run.totals.find((t) => t.currency === 'USD');
  assert.equal(usd.measured, 5000000);
  assert.equal(usd.calculated, 3200000);
  assert.equal(usd.amount, usd.calculated + usd.estimated + usd.measured);
  assert.equal(body.run.n_measured, 1);
  assert.equal(body.run.n_calculated, 1);
});

test('measured wins over saved answers for the same use case, the amount is the ledger one', async () => {
  set({ useCases: ['A'], ledgerBySession: { 42: [stake('A', 10000)] }, answersBySession: { 42: [saved('A', 3200000)] } });
  const { body } = await get(`/api/inspire/value/totals?${QUERY}&session_id=42`);
  assert.equal(body.use_cases.A.status, 'measured');
  assert.equal(body.use_cases.A.amount, 5000000);
  const usd = body.run.totals.find((t) => t.currency === 'USD');
  assert.deepEqual([usd.measured, usd.calculated, usd.estimated, usd.amount], [5000000, 0, 0, 5000000]);
  assert.deepEqual([body.run.n_measured, body.run.n_calculated], [1, 0]);
});

test('all runs: n_measured and the per-run measured add up', async () => {
  set({ useCases: ['A'], sessions: [['41', 'One', '2026-11-01'], ['42', 'Two', '2026-11-02'], ['43', 'Three', '2026-11-03']],
    ledgerBySession: { 41: [stake('A', 10000)], 43: [stake('A', 20000)] }, answersBySession: { 42: [saved('A', 300)] } });
  const { status, body } = await get(`/api/inspire/value/totals?${QUERY}`);
  assert.equal(status, 200, JSON.stringify(body));
  assert.deepEqual(body.runs.map((r) => r.n_measured), [1, 0, 1]);
  assert.equal(body.all.n_measured, 2);
  const usd = (totals) => totals.find((t) => t.currency === 'USD');
  assert.equal(usd(body.runs[0].totals).measured, 5000000);
  assert.equal(usd(body.runs[2].totals).measured, 10000000);
  // Both runs measured the same table: one pool of money, the larger measurement counts once (REQ-454).
  assert.equal(usd(body.all.totals).measured, 10000000);
  assert.equal(usd(body.all.totals).calculated, 300);
  assert.equal(usd(body.all.totals).amount, 10000300);
});

// opus800 (REQ-800 W04): one run's MVP summary table is listed but not readable by the App; the all-runs totals still answer 200 and the other runs keep their measured value.
test('all runs: one unreadable MVP summary table does not refuse the whole totals read', async () => {
  set({ useCases: ['A'], sessions: [['41', 'One', '2026-11-01'], ['43', 'Other', '2026-11-03']], ledgerBySession: { 41: [stake('A', 10000)], 43: [stake('A', 20000)] },
    deniedSummary: 'hidden_out_summary', specBySession: { 43: JSON.stringify({ use_case_name: 'App', config: { result_table: 'c.s.hidden_out' } }) } });
  const { status, body } = await get(`/api/inspire/value/totals?${QUERY}`);
  assert.equal(status, 200, JSON.stringify(body).slice(0, 300));
  const usd = (totals) => totals.find((t) => t.currency === 'USD');
  assert.equal(usd(body.runs[0].totals).measured, 5000000);
});

// REQ-138 (live walk q138r1, 500 on /value/totals): a listed summary table without the kpi_baseline column (older MVP shape) gives that run no baseline, never a 500.
test('all runs: a summary table without kpi_baseline does not fail the whole totals read', async () => {
  set({ useCases: ['A'], sessions: [['41', 'One', '2026-11-01'], ['43', 'Other', '2026-11-03']], ledgerBySession: { 41: [stake('A', 10000)], 43: [stake('A', 20000)] },
    oldSummary: 'old_out_summary', specBySession: { 43: JSON.stringify({ use_case_name: 'App', config: { result_table: 'c.s.old_out' } }) } });
  const { status, body } = await get(`/api/inspire/value/totals?${QUERY}`);
  assert.equal(status, 200, JSON.stringify(body).slice(0, 300));
  const usd = (totals) => totals.find((t) => t.currency === 'USD');
  assert.equal(usd(body.runs[0].totals).measured, 5000000);
});

// REQ-1177: a result table whose "<name>_summary" exists but holds no kpi_baseline column gives that use case no baseline; it does not 500 the totals read.
test('all runs: a summary table without a kpi_baseline column does not refuse the whole totals read', async () => {
  set({ useCases: ['A'], sessions: [['41', 'One', '2026-11-01'], ['43', 'Other', '2026-11-03']], ledgerBySession: { 41: [stake('A', 10000)], 43: [stake('A', 20000)] },
    noKpiSummary: 'plain_summary', specBySession: { 43: JSON.stringify({ use_case_name: 'App', config: { result_table: 'c.s.plain' } }) } });
  const { status, body } = await get(`/api/inspire/value/totals?${QUERY}`);
  assert.equal(status, 200, JSON.stringify(body).slice(0, 300));
  const usd = (totals) => totals.find((t) => t.currency === 'USD');
  assert.equal(usd(body.runs[0].totals).measured, 5000000);
});

// The snapshot of the unchanged /value/yearly reply for the same fake warehouse (taken on the commit before this change).
const YEARLY_SNAPSHOT = '{"use_cases":{"A":{"verb":"REDUCE COST","period":"Per Year","estimated":true,"entries":[{"kind":"money","unit":"USD","amount":5000000}],"basis":{"sampled_records":100,"eligible_records":10000,"days":73}}},"disclaimer":"Estimated or calculated value, not a promised value. Databricks does not promise or guarantee this number. Specialist business value teams in your organization must validate every number before it is shared or used in a decision."}';
test('GET /api/inspire/value/yearly is byte-identical', async () => {
  set({ useCases: ['A'], ledgerBySession: { 42: [stake('A', 10000)] } });
  const { text } = await get(`/api/inspire/value/yearly?${QUERY}&session_id=42`);
  assert.equal(text, YEARLY_SNAPSHOT);
});

// RC11KF-K16-01: the Start page totals read the warehouse a fixed number of times however many runs it lists (no query per run).
test('all runs: the number of SQL statements does not grow with the number of runs', async () => {
  const count = async (n) => {
    const ids = Array.from({ length: n }, (_x, i) => String(100 + i));
    set({ useCases: ['A'], sessions: ids.map((id) => [id, `Run ${id}`, '2026-11-01']), ledgerBySession: Object.fromEntries(ids.map((id) => [id, [stake('A', 10000)]])) });
    state.calls = [];
    const { status } = await get(`/api/inspire/value/totals?${QUERY}`);
    assert.equal(status, 200);
    const made = state.calls.length;
    state.calls = null;
    return made;
  };
  const few = await count(2);
  const many = await count(10);
  assert.equal(many, few, `statements for 2 runs: ${few}, for 10 runs: ${many}`);
});
