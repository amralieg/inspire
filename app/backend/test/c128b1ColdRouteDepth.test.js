// c128b1 (REQ-1389): the cold-load routes of Review (sessions, run-figures) and the value page (case-plan) answered in 3 to 4 s because their
// workspace calls waited on each other. This counts, per route, the calls and the rounds they wait in (support/depthTrace.js), not wall time.
const out = (...a) => process.stdout.write(`${a.join(' ')}\n`);
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeTrace } = require('./support/depthTrace');
const { makeApp, listen } = require('./support/implementApp');

const COLUMNS = [{ column_name: 'region', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'event_date', data_type: 'DATE', ordinal_position: 2 }];
const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: 'main.s.t', inspire_database_name: 'main.inspire', generation_path: '/tmp/out', table_scope: JSON.stringify({}) };
const PLAN = { case_noun: 'order', case_filter: null, groupings: [], metrics: [], drivers: [{ id: 'revenue_uplift', label: 'Uplift', on: true, why: 'more sales', asks: [
  { id: 'base_revenue_per_year', source: 'estimate', default: 1000000, why: 'a guess' }, { id: 'uplift_pct', source: 'estimate', default: 100, why: 'a guess' }] }] };

async function casePlan() {
  const trace = makeTrace();
  const made = makeApp({ trace, forwardedToken: 'person-tok', session: SESSION, columns: COLUMNS,
    workspace: ({ path: p, body }) => {
      if (p === '/api/2.0/serving-endpoints') return [{ endpoints: [{ name: 'chat-new', state: { ready: 'READY' }, task: 'llm/v1/chat' }] }];
      if (!p.endsWith('/chat-new/invocations')) return undefined;
      const first = String(body.messages[0].content);
      if (/^You anchor/.test(first)) return [{ choices: [{ message: { content: '{}' } }] }, 200];
      if (/^You review/.test(first)) return [{ choices: [{ message: { content: JSON.stringify({ approved: true, amount: 0, reason: 'ok' }) } }] }, 200];
      return [{ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(PLAN) } }] }, 200];
    },
    statements: { 'AS records': { rows: [{ g: 'north', records: '1000', days: '365', records_total: '1000' }] } } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/value/case-plan`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'p@example.com' },
      body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_id: 'N01-U01', table: 'main.s.t' }) });
    return { status: resp.status, data: await resp.json(), trace, made };
  } finally {
    await srv.close();
  }
}

const reads = (trace, pattern) => trace.log.filter((e) => pattern.test(e.label)).length;

test('case-plan: the model endpoint list is read with the first reads, and the session row is read once (7 rounds and 2 session reads before)', async () => {
  const got = await casePlan();
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(got.made.state.sessionReads, 1, 'the Data Filters and the use case business name share one read of the session row');
  const list = got.trace.log.find((e) => /serving-endpoints$/.test(e.label));
  assert.equal(list.depth, 1, 'the endpoint list waits for no other read');
  assert.ok(got.trace.depth() <= 6, `rounds: ${got.trace.depth()}\n${got.trace.log.map((e) => `${e.depth} ${e.label}`).join('\n')}`);
});

const S = require('./support/serverApp');
test.after(() => S.stopServer());
async function traced(path, listed = {}) {
  S.reset({ notebookPresent: true, runStates: { 801: 'RUNNING' }, sessionList: [1, 2, 3].map((n) => ({ session_id: String(6000 + n), business_name: `Biz ${n}`, completed_percent: 100, create_at: `2026-11-0${n}T09:00:00Z`, business_runs: 1, business_rank: 1, ...listed })) });
  await S.startServer();
  await S.request('GET', `/api/inspire/sessions?inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}`, { person: 'warm@example.com' }); // the App token is fetched once per process, not per request
  const trace = makeTrace();
  const original = global.fetch;
  global.fetch = trace.wrap((url, opts) => original(url, opts), 'fetch', 0);
  trace.labelOf = (url, opts) => `${String(url).replace(/^https?:\/\/[^/]+/, '')} ${typeof opts?.body === 'string' ? (JSON.parse(opts.body).statement || '') : ''}`;
  try {
    const got = await S.request('GET', path, { person: 'reader@example.com' });
    return { got, trace };
  } finally {
    global.fetch = original;
  }
}
const Q = `inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}`;
test('run-figures: the App ACL is read once and the figures and previews are read together (9 rounds, 13 calls, 4 ACL reads before)', async () => {
  const { got, trace } = await traced(`/api/inspire/run-figures?${Q}&session_id=42`);
  assert.equal(got.status, 200, got.text);
  const detail = trace.log.map((e) => `${e.depth} ${e.label}`).join('\n');
  assert.equal(reads(trace, /scim\/v2\/Me/), 1, `the identity and the App ACL are read once per request\n${detail}`);
  assert.equal(reads(trace, /permissions\/apps/), 1, detail);
  const [figures, previews] = ['usecase_count', 'name_with_technique, rn'].map((needle) => trace.log.find((e) => e.label.includes(needle)));
  assert.equal(figures.depth, previews.depth, `the figures and the previews do not wait for each other\n${detail}`);
  assert.ok(trace.depth() <= 5 && trace.calls() <= 7, `rounds ${trace.depth()}, calls ${trace.calls()}\n${detail}`);
});

test('sessions: the App ACL is read once beside the session list, and the listed runs wait in 4 rounds (8 rounds, 25 calls, 6 ACL reads before)', async () => {
  const { got, trace } = await traced(`/api/inspire/sessions?${Q}`);
  assert.equal(got.status, 200, got.text);
  const detail = trace.log.map((e) => `${e.depth} ${e.label}`).join('\n');
  assert.equal(reads(trace, /scim\/v2\/Me/), 1, detail);
  assert.equal(reads(trace, /permissions\/apps/), 1, detail);
  assert.ok(trace.depth() <= 4 && trace.calls() <= 15, `rounds ${trace.depth()}, calls ${trace.calls()}\n${detail}`);
});

test('h1389o: the value page and the use case lists wait in at most 4 rounds with the same calls (estimates 12, totals 6, portfolio and use cases 5 rounds before)', async () => {
  const routes = [[`/api/inspire/value/estimates?${Q}`, 25], [`/api/inspire/value/totals?${Q}`, 12], [`/api/inspire/portfolio?${Q}`, 9],
    [`/api/inspire/usecases?${Q}&all_sessions=1&limit=400`, 7], [`/api/inspire/usecases?${Q}&session_id=6001`, 8], [`/api/inspire/value/estimates?${Q}&session_id=6001`, 10],
    [`/api/inspire/value?${Q}&session_id=6001`, 6], [`/api/inspire/run-figures?${Q}&session_id=6001`, 7]];
  for (const [path, calls] of routes) {
    const { got, trace } = await traced(path);
    assert.equal(got.status, 200, `${path}\n${got.text}`);
    const detail = trace.log.map((e) => `${e.depth} ${e.label}`).join('\n');
    assert.ok(trace.depth() <= 4 && trace.calls() <= calls, `${path}: rounds ${trace.depth()}, calls ${trace.calls()}\n${detail}`);
  }
});

test('h1389o: a request that already names the pinned database and warehouse reads the session scope without waiting on the App ACL', async () => {
  const { trace } = await traced(`/api/inspire/usecases?${Q}&session_id=6001`);
  const scope = trace.log.find((e) => /catalogs, schemas_str, tables_str/.test(e.label));
  const acl = trace.log.find((e) => /permissions\/apps/.test(e.label));
  assert.equal(scope.depth, 1, trace.log.map((e) => `${e.depth} ${e.label}`).join('\n'));
  assert.ok(!acl || acl.depth >= scope.depth, 'the ACL is read beside, not before, the scope');
});

test('c167hp (REQ-1389): run-figures reads the figures and previews in the first round beside the scope and visibility reads, and waits in 3 rounds (4 before)', async () => {
  const { got, trace } = await traced(`/api/inspire/run-figures?${Q}&session_id=6001`);
  assert.equal(got.status, 200, got.text);
  const detail = trace.log.map((e) => `${e.depth} ${e.label}`).join('\n');
  for (const needle of ['usecase_count', 'name_with_technique, rn']) assert.equal(trace.log.find((e) => e.label.includes(needle)).depth, 1, `${needle} waits for no other read\n${detail}`);
  assert.ok(trace.depth() <= 3 && trace.calls() <= 7, `rounds ${trace.depth()}, calls ${trace.calls()}\n${detail}`);
});

test('c178r31 (REQ-1389): the sessions route asks whether the profile tables exist in the first round, so the profile links read waits in round 2 (3 before)', async () => {
  const { got, trace } = await traced(`/api/inspire/sessions?${Q}`);
  assert.equal(got.status, 200, got.text);
  const detail = trace.log.map((e) => `${e.depth} ${e.label}`).join('\n');
  const present = trace.log.find((e) => /information_schema\.tables/.test(e.label));
  const links = trace.log.find((e) => /profile_id AS profile_id/.test(e.label));
  assert.equal(present.depth, 1, detail);
  assert.ok(links.depth <= 2, detail);
});

test('c190 (REQ-1389): the sessions route reads the scope of the listed runs with the list, not in a second statement after it', async () => {
  const { got, trace } = await traced(`/api/inspire/sessions?${Q}&all=1`, { catalogs: '', schemas_str: '', tables_str: 'main.s.t' });
  assert.equal(got.status, 200, got.text);
  const detail = trace.log.map((e) => `${e.depth} ${e.label}`).join('\n');
  assert.equal(reads(trace, /SELECT session_id, catalogs, schemas_str, tables_str/), 0, detail);
  assert.ok(got.data.sessions.every((s) => !('schemas_str' in s) && !('tables_str' in s)), 'the scope columns are not sent to the page');
  assert.ok(trace.depth() <= 3 && trace.calls() <= 13, `rounds ${trace.depth()}, calls ${trace.calls()}\n${detail}`);
});
