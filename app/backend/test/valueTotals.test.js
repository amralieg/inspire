// REQ-439 (C6): the run and all-runs value totals include the saved Calculate values. Latest version per use case, per currency, never converted.
const test = require('node:test');
const { HOST } = require('./support/testHost'); // sync Q-C22-5
const assert = require('node:assert/strict');
const http = require('node:http');
const { startInspire } = require('./support/serverProcess');
const VT = require('../lib/valueTotals');

const ANSWER_COLUMNS = ['use_case_id', 'version', 'answers', 'yearly', 'saved_at', 'saved_by', 'note'];
const QUERY = 'inspire_database=c.s&warehouse_id=w1';
const CAP = 20;

const saved = (id, version, amount, { shape = 2, calculated = false, currency = 'USD', verb = 'REDUCE COST' } = {}) => [
  id, String(version), JSON.stringify(shape ? { shape, currency, calculated, plan: { basis: 'use_case', use_case_id: id } } : { currency }), // FX-34: a current estimate carries its own plan basis
  JSON.stringify({ verb, calculated, estimated: !calculated, currency, total: { unit: currency, amount }, parts: [{ id: 'p', verb, amount }] }), '2026-11-21 10:00:00', 'p@example.com', '',
];
const RULE = { use_case_name: 'App', money: { currency: 'convert', base: 'USD', value: { method: 'fixed', amount: 50, currency: 'USD' } }, config: { result_table: 'c.s.orders' } };

// answersBySession: { '42': [rows of every version] }. Like the real table, the latest version per use case is read.
function fakeWarehouse(state) {
  // The list form (`session_id IN (...)`) answers the rows of every listed session, each led by its session_id column.
  const sidsOf = (sql) => { const m = /session_id IN \(([^)]*)\)/.exec(sql); return m ? m[1].split(',').map((x) => x.replace(/['\s]/g, '')) : null; };
  const answer = (sql, parameters) => {
    // SEC-02: the session check reads the scope row (one readable table) and probes the table with the person's token.
    if (/schemas_str, tables_str FROM/.test(sql)) return { columns: ['session_id', 'catalogs', 'schemas_str', 'tables_str'], rows: ((/session_id (?:=|IN) \(?([\d, ]+)\)?/.exec(sql) || [])[1] || '').split(',').map((x) => x.trim()).filter(Boolean).map((id) => [id, '', '', 'main.s.t']) };
    const bound = Object.fromEntries((parameters || []).map((p) => [p.name, p.value]));
    const listed = sql.includes('session_id IN (') ? (sql.includes('__inspire_value_answers') ? Object.values(bound).map(String) : sidsOf(sql)) : null;
    if (listed && !(sql.includes('ORDER BY create_at DESC') || sql.includes('business_rank'))) {
      const per = (rowsOf) => listed.flatMap((sid) => rowsOf(sid).map((row) => [sid, ...row]));
      if (sql.includes('__inspire_value_answers')) {
        return { columns: ['session_id', ...ANSWER_COLUMNS], rows: per((sid) => {
          const latest = new Map();
          for (const row of (state.answersBySession[sid] || [])) {
            if (!latest.has(row[0]) || Number(row[1]) > Number(latest.get(row[0])[1])) latest.set(row[0], row);
          }
          return [...latest.values()];
        }) };
      }
      if (sql.includes('primary_table FROM')) return { columns: ['session_id', 'id', 'primary_table'], rows: per(() => state.useCases.map((id) => [id, state.noTable.includes(id) ? '' : 'c.s.orders'])) };
      if (sql.includes('business_domain')) return { columns: ['session_id', 'id', 'business_domain', 'value_estimate'], rows: per(() => state.useCases.map((id) => [id, 'D', null])) };
      if (sql.includes('ORDER BY spec_version')) return { columns: ['session_id', 'use_case_id', 'spec'], rows: per(() => (state.useCases.includes('C') ? [['C', JSON.stringify(RULE)]] : [])) };
      return { columns: ['session_id', 'x'], rows: [] };
    }
    if (sql.includes('__inspire_value_answers')) {
      const sid = Object.values(bound)[0];
      const latest = new Map();
      for (const row of (state.answersBySession[sid] || [])) {
        if (!latest.has(row[0]) || Number(row[1]) > Number(latest.get(row[0])[1])) latest.set(row[0], row);
      }
      return { columns: ANSWER_COLUMNS, rows: [...latest.values()] };
    }
    if ((sql.includes('ORDER BY create_at DESC') || sql.includes('business_rank'))) return { columns: ['session_id', 'business_name', 'create_at', 'business_rank'], rows: state.sessions };
    if (sql.includes('primary_table FROM')) return { columns: ['id', 'primary_table'], rows: state.useCases.map((id) => [id, state.noTable.includes(id) ? '' : 'c.s.orders']) };
    if (sql.includes('SELECT id, business_domain')) return { columns: ['id', 'business_domain', 'value_estimate'], rows: state.useCases.map((id) => [id, 'D', null]) };
    if (sql.includes('PARTITION BY use_case_id ORDER BY spec_version')) return { columns: ['use_case_id', 'spec'], rows: state.useCases.includes('C') ? [['C', JSON.stringify(RULE)]] : [] };
    if (sql.includes('information_schema.tables WHERE table_name IN')) return { columns: ['table_schema', 'table_name'], rows: [['s', 'orders_summary']] };
    if (sql.includes('_summary` WHERE use_case_id')) return { columns: ['t', 'use_case_id', 'kpi_baseline'], rows: [['c.s.orders', 'C', '22000']] };
    return { columns: ['x'], rows: [] };
  };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      const sent = body ? JSON.parse(body) : {};
      const parameters = (sent.parameters || []).map((p) => ({ name: p.name, value: p.value }));
      state.sent.push({ sql: String(sent.statement || ''), parameters });
      res.setHeader('Content-Type', 'application/json');
      if (state.missing && /__inspire_session\b/.test(String(sent.statement || ''))) {
        return res.end(JSON.stringify({ statement_id: 's', status: { state: 'FAILED', error: { message: '[TABLE_OR_VIEW_NOT_FOUND] The table or view c.s.__inspire_session cannot be found.' } } }));
      }
      const { columns, rows } = answer(String(sent.statement || ''), parameters);
      res.end(JSON.stringify({ statement_id: 's', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: columns.map((name) => ({ name })) }, total_chunk_count: 1 }, result: { data_array: rows } }));
    });
  });
  return new Promise((resolve) => server.listen(0, HOST, () => resolve({ server, url: `http://${HOST}:${server.address().port}` })));
}

const state = { answersBySession: {}, sessions: [], useCases: [], noTable: [], sent: [] };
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
  return { status: resp.status, body: await resp.json() };
};
const set = (patch) => Object.assign(state, { answersBySession: {}, sessions: [], useCases: [], noTable: [], missing: false }, patch);
const usd = (totals) => totals.find((t) => t.currency === 'USD');

test('a run of 4 use cases: calculated, saved-not-calculated, rule estimate, nothing', async () => {
  set({ useCases: ['A', 'B', 'C', 'D'], answersBySession: { 42: [saved('A', 1, 3200000, { calculated: true }), saved('B', 1, 2400000)] } });
  const { status, body } = await get(`/api/inspire/value/totals?${QUERY}&session_id=42`);
  assert.equal(status, 200, JSON.stringify(body));
  assert.deepEqual(body.run.totals, [{ currency: 'USD', amount: 6700000, calculated: 3200000, estimated: 3500000 }]);
  assert.deepEqual([body.run.n, body.run.n_calculated, body.run.n_estimated, body.run.n_none], [4, 1, 2, 1]);
  assert.deepEqual(['A', 'B', 'C', 'D'].map((id) => body.use_cases[id].status), ['calculated', 'estimated', 'estimated', 'none']);
  assert.equal(body.use_cases.A.amount, 3200000);
  assert.equal(body.use_cases.A.currency, 'USD');
});

test('a use case with no table is no_data', async () => {
  set({ useCases: ['A', 'D'], noTable: ['D'], answersBySession: { 42: [saved('A', 1, 10, { calculated: true })] } });
  const { body } = await get(`/api/inspire/value/totals?${QUERY}&session_id=42`);
  assert.equal(body.use_cases.D.status, 'no_data');
});

test('two currencies in one run are two totals rows, never added', async () => {
  set({ useCases: ['A', 'B'], answersBySession: { 42: [saved('A', 1, 100, { calculated: true, currency: 'EUR' }), saved('B', 1, 50, { calculated: true, currency: 'USD' })] } });
  const { body } = await get(`/api/inspire/value/totals?${QUERY}&session_id=42`);
  assert.deepEqual(body.run.totals.map((t) => [t.currency, t.amount]).sort(), [['EUR', 100], ['USD', 50]]);
});

test('only the latest version counts, an undo row included', async () => {
  set({ useCases: ['A'], answersBySession: { 42: [saved('A', 1, 1000000, { calculated: true }), saved('A', 2, 2000000, { calculated: true })] } });
  assert.equal(usd((await get(`/api/inspire/value/totals?${QUERY}&session_id=42`)).body.run.totals).amount, 2000000);
  state.answersBySession[42].push(saved('A', 3, 1000000, { calculated: true }));
  assert.equal(usd((await get(`/api/inspire/value/totals?${QUERY}&session_id=42`)).body.run.totals).amount, 1000000);
});

test('all runs: one row per run and all.totals is their sum', async () => {
  set({ useCases: ['A'], sessions: [['41', 'One', '2026-11-01'], ['42', 'Two', '2026-11-02'], ['43', 'Three', '2026-11-03']],
    answersBySession: { 41: [saved('A', 1, 1e6, { calculated: true })], 42: [saved('A', 1, 2e6)], 43: [saved('A', 1, 3e6, { calculated: true })] } });
  const { status, body } = await get(`/api/inspire/value/totals?${QUERY}`);
  assert.equal(status, 200, JSON.stringify(body));
  assert.deepEqual(body.runs.map((r) => [r.session_id, r.name, r.created_at]), [['41', 'One', '2026-11-01'], ['42', 'Two', '2026-11-02'], ['43', 'Three', '2026-11-03']]);
  assert.deepEqual(usd(body.all.totals), { currency: 'USD', amount: 6e6, calculated: 4e6, estimated: 2e6 });
  assert.equal(body.all.n_calculated, 2);
  assert.equal(body.all.n_estimated, 1);
  assert.ok(!body.truncated);
});

// RC6-SET-02 (T-SET-06): the runs list stays at the cap, but the all-runs total counts the latest run of every business, however many runs there are.
test('C47-CUJ-B-BUG-24: more sessions than the list cap: the runs list is the cap, the total counts the latest run of every business', async () => {
  const sessions = Array.from({ length: CAP + 3 }, (_, i) => [String(100 + i), `R${i}`, '2026-11-01', i === 1 ? 2 : 1]);  // R1 is an older run of a business
  set({ useCases: ['A'], sessions, answersBySession: Object.fromEntries(sessions.map(([sid], i) => [sid, [saved('A', 1, (i + 1) * 1e6, { calculated: true })]])) });
  const { body } = await get(`/api/inspire/value/totals?${QUERY}`);
  assert.ok(!body.truncated);
  assert.equal(body.runs.length, CAP);
  const every = sessions.reduce((sum, _s, i) => sum + (i === 1 ? 0 : (i + 1) * 1e6), 0);
  assert.equal(usd(body.all.totals).amount, every);
});

// REQ-488 REQ-096 REQ-594i REQ-654 (C47-CUJ-B-GAPS-G17): a run past the runs list cap is still a card on Start (the full list), so its run value
// comes in more_runs; the runs and more_runs of the latest run of each business add up to the all-runs total.
test('runs past the list cap carry their run value in more_runs, and the run totals add up to the all-runs total', async () => {
  const sessions = Array.from({ length: CAP + 3 }, (_, i) => [String(100 + i), `R${i}`, '2026-11-01', i === 1 ? 2 : 1]);
  set({ useCases: ['A'], sessions, answersBySession: Object.fromEntries(sessions.map(([sid], i) => [sid, [saved('A', 1, (i + 1) * 1e6, { calculated: true })]])) });
  const { body } = await get(`/api/inspire/value/totals?${QUERY}`);
  const every = [...body.runs, ...(body.more_runs || [])];
  assert.deepEqual(every.map((r) => r.session_id).sort(), sessions.map(([sid]) => sid).sort());
  assert.ok(every.every((r) => usd(r.run_value.totals).amount > 0));
  const counted = new Set(sessions.filter((s) => s[3] === 1).map((s) => s[0]));
  assert.equal(every.filter((r) => counted.has(r.session_id)).reduce((a, r) => a + usd(r.run_value.totals).amount, 0), usd(body.all.totals).amount);
});

test('a first-run database (no session table) answers 200 with no runs and first_run, never the SQL error', async () => {
  set({ missing: true });
  const res = await fetch(`${inspire.url}/api/inspire/value/totals?${QUERY}`, { headers: { 'x-forwarded-email': 'person@example.com', 'x-forwarded-access-token': 'person-token' } });
  const text = await res.text();
  const body = JSON.parse(text);
  assert.equal(res.status, 200, text);
  assert.deepEqual(body.runs, []);
  assert.equal(body.first_run, true);
  assert.deepEqual(body.all, VT.mergedRunValueOf([]));
  assert.ok(!body.truncated);
  assert.ok(!text.includes('TABLE_OR_VIEW_NOT_FOUND'), text);
  const est = await get(`/api/inspire/value/estimates?${QUERY}`);
  assert.equal(est.status, 200, JSON.stringify(est.body));
  assert.equal(est.body.first_run, true);
});

test('by_verb sums per currency and verb', async () => {
  set({ useCases: ['A', 'B', 'C'], answersBySession: { 42: [saved('A', 1, 10e6, { calculated: true, verb: 'REDUCE COST' }), saved('B', 1, 5e6, { verb: 'REDUCE COST' }),
    saved('C', 1, 7e6, { calculated: true, verb: 'GROW REVENUE' })] } });
  const { body } = await get(`/api/inspire/value/totals?${QUERY}&session_id=42`);
  const key = (r) => `${r.currency}|${r.verb}`;
  assert.deepEqual(body.run.by_verb.map((r) => [key(r), r.amount]).sort(), [['USD|GROW REVENUE', 7e6], ['USD|REDUCE COST', 15e6]]);
});

test('a non-numeric session_id is 400', async () => {
  const { status } = await get(`/api/inspire/value/totals?${QUERY}&session_id=abc`);
  assert.equal(status, 400);
});

// REQ-439: the all-runs read is one statement per kind for all listed runs, not about seven per run.
const runsOf = (count) => Array.from({ length: count }, (_, i) => String(200 + i));
const withRuns = (count) => {
  const ids = runsOf(count);
  set({ useCases: ['A', 'B', 'D'], sessions: ids.map((sid) => [sid, `R${sid}`, '2026-11-01']),
    answersBySession: Object.fromEntries(ids.map((sid, i) => [sid, [saved('A', 1, 100 + i, { calculated: i % 2 === 0 }), saved('B', 1, 10 * (i + 1), { currency: i % 3 ? 'USD' : 'EUR' })]])) });
  return ids;
};
const sentFor = async (route) => {
  state.sent.length = 0;
  const reply = await get(route);
  // SEC-02: the session check (the scope row and one LIMIT 0 probe per table) is not part of the value read being counted.
  return { reply, sent: state.sent.map((s) => s.sql).filter((sql) => !/schemas_str, tables_str FROM|LIMIT 0\s*$/.test(sql)) };
};

test('the all-runs read sends the same few statements for 2 runs and for 10 runs', async (t) => {
  withRuns(2);
  const two = await sentFor(`/api/inspire/value/totals?${QUERY}`);
  withRuns(10);
  const ten = await sentFor(`/api/inspire/value/totals?${QUERY}`);
  t.diagnostic(`statements: 2 runs ${two.sent.length}, 10 runs ${ten.sent.length}`);
  assert.equal(two.reply.status, 200);
  assert.equal(ten.reply.body.runs.length, 10);
  assert.equal(two.sent.length, ten.sent.length, `2 runs sent ${two.sent.length}, 10 runs sent ${ten.sent.length}`);
  assert.ok(ten.sent.length <= 8, `${ten.sent.length} statements`);
});

test('all-runs rows equal the single-run read of each session, and all is mergeRuns of them', async () => {
  const ids = withRuns(10);
  const { body } = await get(`/api/inspire/value/totals?${QUERY}`);
  assert.equal(body.runs.length, 10);
  for (const [i, sid] of ids.entries()) {
    const one = (await get(`/api/inspire/value/totals?${QUERY}&session_id=${sid}`)).body.run;
    const pick = ({ n, n_calculated, n_estimated, n_measured, n_none, totals }) => ({ n, n_calculated, n_estimated, n_measured, n_none, totals });
    assert.equal(body.runs[i].session_id, sid);
    assert.deepEqual(pick(body.runs[i]), pick(one), `run ${sid}`);
  }
  // FX-34 (REQ-448): all is the one merged run value (valueTotals.mergedRunValueOf), with the same totals and counts mergeRuns gives.
  const counts = ({ totals, n_calculated, n_estimated, n_measured }) => ({ totals, n_calculated, n_estimated, n_measured });
  assert.deepEqual(counts(body.all), counts(VT.mergeRuns(body.runs)));
  assert.equal(body.all.n, body.runs.reduce((s, r) => s + r.n, 0));
});

test('a single-run read never sends the same statement twice', async () => {
  set({ useCases: ['A', 'B', 'C'], answersBySession: { 42: [saved('A', 1, 5, { calculated: true })] } });
  state.sent.length = 0;
  const { status } = await get(`/api/inspire/value/totals?${QUERY}&session_id=42`);
  assert.equal(status, 200);
  const keys = state.sent.filter((s) => !/schemas_str, tables_str FROM|LIMIT 0\s*$/.test(s.sql)).map((s) => JSON.stringify([s.sql, s.parameters]));
  const dup = keys.filter((k, i) => keys.indexOf(k) !== i);
  assert.deepEqual(dup, [], `${keys.length} statements, ${dup.length} repeated`);
});

test('RC11-C-02: a saved value the plan review did not cover is a provisional estimate in the totals, as on the card', () => {
  const answers = (review) => ({ shape: 2, currency: 'USD', calculated: true, plan: { basis: 'use_case', use_case_id: 'U1', review } });
  const yearly = { verb: 'REDUCE COST', calculated: true, currency: 'USD', total: { unit: 'USD', amount: 275100 }, parts: [{ id: 'p', verb: 'REDUCE COST', amount: 275100 }] };
  const of = (review) => VT.useCaseOf({ id: 'U1', saved: { answers: answers(review), yearly } }).status;
  assert.equal(of({ approved: true, amount: 458500, reason: 'fits' }), 'estimated');
  assert.equal(of({ approved: true, amount: 275000, reason: 'fits' }), 'calculated');
  assert.equal(of(undefined), 'calculated');
  // T-VAL-05-a: the save stamps accepted_amount with its total, so a review of another amount still reads Reviewed.
  assert.equal(of({ approved: true, amount: 458500, accepted_amount: 275100, reason: 'fits' }), 'calculated');
});

test('RC11K3-K10-02: a rule estimate or measured value is capped at the yearly maximum, in its own currency, and says so', () => {
  const huge = VT.useCaseOf({ id: 'A', estimate: { status: 'estimated', currency: 'USD', per_record: 1e12, baseline: 1e9, amount: 1.3448e21 } });
  assert.deepEqual([huge.amount, huge.capped], [1e10, true]);
  const aed = VT.useCaseOf({ id: 'B', measured: { verb: 'x', entries: [{ kind: 'money', unit: 'AED', amount: 1e21 }] } });
  assert.ok(aed.amount <= 1e10 * 3.7 * 1.05 && aed.amount > 1e10 * 3, `got ${aed.amount}`);
  const fine = VT.useCaseOf({ id: 'C', estimate: { status: 'estimated', currency: 'USD', amount: 5e6 } });
  assert.deepEqual([fine.amount, fine.capped], [5e6, undefined]);
});

test('RC11KF-K23-01: a saved value above the yearly maximum is not calculated, with its reason, and never adds to the run total', () => {
  const yearly = (amount) => ({ verb: 'REDUCE COST', calculated: true, currency: 'USD', total: { unit: 'USD', amount }, parts: [{ id: 'p', verb: 'REDUCE COST', amount }] });
  const answers = { shape: 2, currency: 'USD', calculated: true, plan: { basis: 'use_case', use_case_id: 'U1' } };
  const huge = VT.useCaseOf({ id: 'U1', saved: { answers, yearly: yearly(3e17) } });
  assert.deepEqual([huge.status, huge.amount], ['not_estimated', null]);
  assert.match(huge.reason, /too large/);
  const ok = VT.useCaseOf({ id: 'U2', saved: { answers: { ...answers, plan: { basis: 'use_case', use_case_id: 'U2' } }, yearly: yearly(5e6) } });
  assert.equal(ok.status, 'calculated');
  assert.deepEqual(VT.runValueOf({ U1: huge, U2: ok }).totals.map((t) => t.amount), [5e6]);
});

test('RC11K5-K03b-06: runValueOf carries what the total leaves out, so the Review header can say it in words', () => {
  const cases = { a: { status: 'estimated', currency: 'USD', verb: 'Save', amount: 50, check: { outside: 'low' } }, b: { status: 'estimated', currency: 'USD', verb: 'Save', amount: 5e6 } };
  const v = VT.runValueOf(cases);
  assert.ok(Array.isArray(v.excluded) && v.excluded.reduce((s, e) => s + e.n, 0) === 1, JSON.stringify(v.excluded));
});

test('REQ-611: the run value carries a 3-year return over the use cases that meet the quality bar, naming what it leaves out', () => {
  const withEco = (id, amount, eco) => [id, '1', JSON.stringify({ shape: 2, currency: 'USD', calculated: true, plan: { basis: 'use_case', use_case_id: id }, economics: eco }),
    JSON.stringify({ verb: 'REDUCE COST', calculated: true, estimated: false, currency: 'USD', total: { unit: 'USD', amount }, parts: [{ id: 'p', verb: 'REDUCE COST', amount }] }), '2026-11-21 10:00:00', 'u', ''];
  const VA = require('../lib/valueAnswers');
  const rows = [withEco('a', 1000, { build_cost: 300, run_cost_per_year: 100, ramp_pct: [100, 100, 100] }), withEco('b', 5000, { build_cost: 100 }), withEco('c', 700, {})];
  const asRow = (r) => Object.fromEntries(['use_case_id', 'version', 'answers', 'yearly', 'saved_at', 'saved_by', 'note'].map((k, i) => [k, r[i]]));
  const saved = new Map(rows.map((r) => [r[0], VA.versionOf(asRow(r))]));
  const run = VT.runOf({ ids: ['a', 'b', 'c'], saved, estimates: {}, measured: {}, noTable: new Set(), tables: { a: 't', b: 't2', c: 't3' }, eliteOf: { a: 'ELITE', b: 'FALLBACK_BELOW_BAR', c: 'ELITE' } });
  const roi = VT.runValueOf(run.use_cases).roi;
  assert.equal(roi.n, 1);
  assert.equal(roi.roi_3y, 4);
  assert.deepEqual(roi.excluded, { below_bar: 1, other_currency: 0, no_cost: 1 });
  const none = VT.runValueOf(VT.runOf({ ids: ['c'], saved, estimates: {}, measured: {}, noTable: new Set(), tables: { c: 't3' }, eliteOf: {} }).use_cases).roi;
  assert.equal(none.roi_3y, null);
  assert.match(none.reason, /no return on investment/);
});
