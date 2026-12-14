// C36-W2-01: the launch check answers on a whole-catalog scope (1,435 tables in 21 catalogs) well inside the App proxy's request limit.
const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./support/c23SecLaunch');
const { LAUNCH_CHECK_MS } = require('../lib/launchDeadline');

const CATALOGS = 21;
const SCHEMAS = 7;
const tables = Array.from({ length: 1435 }, (_v, i) => `c${i % CATALOGS}.s${i % SCHEMAS}.t${i}`);
const scope = Array.from({ length: CATALOGS }, (_v, i) => `c${i}`).join(',');
const path = (c) => new URL(`http://x${c.path}`).pathname;
// the schemas c<k> holds: every catalog holds the schemas s<i % 7> of its tables (i % 21 === k), so 7 schemas each
const schemasOf = (k) => new Set(tables.filter((t) => t.startsWith(`c${k}.`)).map((t) => t.split('.')[1])).size;
const onePass = Array.from({ length: CATALOGS }, (_v, k) => schemasOf(k)).reduce((a, b) => a + b, 0);

test('C36-W2-01: POST /api/run/check over 1,435 tables in 21 catalogs runs at most 200 SQL statements, lists the scope once, and ends inside 50 s', async () => {
  const started = Date.now();
  const got = await launch({ route: '/api/run/check', tables, scope, layout: true });
  assert.equal(got.status, 200, got.text);
  assert.ok(Array.isArray(got.data.permissions), got.text);
  const sql = got.calls.filter((c) => path(c) === '/api/2.0/sql/statements').length;
  assert.ok(sql <= 200, `${sql} SQL statements`);
  const listings = got.calls.filter((c) => path(c) === '/api/2.1/unity-catalog/tables').length;
  // schemaPlan lists each schema twice by design (browse + readable, ucReads.js:167/:173); the scope listing must reuse the readable one
  assert.ok(listings <= 2 * onePass, `${listings} table listings, two per schema is ${2 * onePass}`);
  assert.ok(Date.now() - started < 50000);
});

test('C36-W2-01: the launch check deadline is under the App proxy limit', () => {
  assert.ok(LAUNCH_CHECK_MS <= 50000);
});

test('C36-W2-01: a policied table at index 1,200 still refuses the check', async () => {
  const got = await launch({ route: '/api/run/check', tables, scope, layout: true, policied: [tables[1200]] });
  assert.match(got.text, /row filter|column mask/i, got.text);
});

// C65-CLS5K (REQ-793): 100 schemas of 50 tables (5,000) at a workspace that answers a REST call in 50 ms and a statement in 300 ms. The check read the
// 4,900 policies 16 at a time in slices and probed 12 statements fewer at a time, so it passed the App proxy's 120 s at real latencies (33 s here).
test('C65-CLS5K: POST /api/run/check over 5,000 tables in 100 schemas answers 200 inside 20 s, and still refuses a policied table', async () => {
  const big = Array.from({ length: 5000 }, (_v, i) => `c.s${i % 100}.t${i}`);
  const picked = Array.from({ length: 100 }, (_v, i) => `c.s${i}`).join(',');
  const started = Date.now();
  const got = await launch({ route: '/api/run/check', tables: big, scope: picked, layout: true, latency: { rest: 50, sql: 300 } });
  assert.equal(got.status, 200, got.text);
  assert.ok(Date.now() - started < 20000, `${Date.now() - started} ms`);
  const policies = got.calls.filter((c) => path(c).startsWith('/api/2.1/unity-catalog/policies/')).length;
  assert.equal(policies, 5000);
  const refused = await launch({ route: '/api/run/check', tables: big, scope: picked, layout: true, policied: [big[4321]] });
  assert.match(refused.text, /row filter|column mask/i, refused.text);
});

// C76-PRELAUNCH-504-100T: 100 tables picked one by one at a workspace that answers a REST call in 300 ms and a statement in 600 ms. The check read the
// tables 8 at a time (13 round trips), then the App's write privileges (8 round trips), then the policies 16 at a time (7 round trips), one stage after
// another: 8.5 s here (4.6 s after), a 504 past the bound; 100 serial table reads were 66 s live. The 50 s launch bound is scaled to 7 s here.
test('C76-PRELAUNCH-504-100T: POST /api/run/check over 100 picked tables at 300 ms a call answers 200 inside a 7 s check bound, and still refuses', async () => {
  const picked = Array.from({ length: 100 }, (_v, i) => `c.s${i % 10}.t${i}`);
  const opts = { route: '/api/run/check', tables: picked, scope: picked.join(','), layout: true, latency: { rest: 300, sql: 600 }, env: { INSPIRE_LAUNCH_CHECK_MS: '7000' } };
  const got = await launch(opts);
  assert.equal(got.status, 200, got.text);
  assert.ok(Array.isArray(got.data.permissions) && !got.data.check_pending, got.text);
  // every picked table is still read once, and the user's pick is the scope checked (no table dropped to save time)
  const reads = got.calls.filter((c) => /^\/api\/2\.1\/unity-catalog\/tables\/[^/]+$/.test(path(c)));
  assert.deepEqual(reads.map((c) => decodeURIComponent(path(c).split('/').pop())).sort(), [...picked].sort());
  assert.equal(got.calls.filter((c) => path(c).startsWith('/api/2.1/unity-catalog/policies/')).length, 100);
  const refused = await launch({ ...opts, policied: [picked[77]] });
  assert.match(refused.text, /row filter|column mask/i, refused.text);
});

// REQ-793 (C65-CLS5K): under the wizard's load the 5,000-table check outlasted the App proxy (504 at 50 s, then at 100 s), so Next stayed off on
// Classify. The check now answers `check_pending` within a fixed bound, goes on in the background, and every later ask joins the same check: the
// wizard's asks cost O(1) workspace round trips each (no ask starts a second check), and the settled answer still refuses a policied table.
const { fakeWorkspace, startInspire } = require('./support/serverProcess');
const { workspaceFor, SIGNED_IN, APP_ENV } = require('./support/c23SecLaunch');

async function askUntilSettled(opts, answerMs) {
  const workspace = await fakeWorkspace(workspaceFor(opts, { personGets: [] }), { delay: opts.delay || ((c) => (path(c) === '/api/2.0/sql/statements' ? opts.latency.sql : opts.latency.rest)) });
  const inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: '/Shared/inspire/dbx_inspire_ai_agent', ...APP_ENV, DATABRICKS_APP_NAME: 'inspire',
    ...(answerMs ? { INSPIRE_RUN_CHECK_ANSWER_MS: String(answerMs) } : {}) });
  const asks = [];
  try {
    const body = JSON.stringify({ params: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': opts.scope } });
    for (let i = 0; i < 60; i += 1) {
      const sent = Date.now();
      const resp = await fetch(`${inspire.url}/api/run/check`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...SIGNED_IN }, body });
      const data = await resp.json();
      asks.push({ ms: Date.now() - sent, status: resp.status, data, text: JSON.stringify(data) });
      if (!data.check_pending) break;
    }
    // entering the next step asks again with the same scope (StartWizard useRunCheck)
    const sent = Date.now();
    const again = await fetch(`${inspire.url}/api/run/check`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...SIGNED_IN }, body });
    const againData = await again.json();
    return { asks, calls: workspace.calls, again: { ms: Date.now() - sent, status: again.status, data: againData, text: JSON.stringify(againData) } };
  } finally {
    await inspire.stop();
    await workspace.close();
  }
}

test('REQ-793: at wizard-load latencies a 5,000-table run check answers within a fixed bound every ask, runs the check once, and settles to 200', async () => {
  const big = Array.from({ length: 5000 }, (_v, i) => `c.s${i % 100}.t${i}`);
  const picked = Array.from({ length: 100 }, (_v, i) => `c.s${i}`).join(',');
  const answerMs = 1500;
  const got = await askUntilSettled({ tables: big, scope: picked, layout: true, latency: { rest: 150, sql: 900 } }, answerMs);
  const last = got.asks[got.asks.length - 1];
  assert.equal(last.status, 200, last.text);
  assert.ok(Array.isArray(last.data.permissions) && !last.data.check_pending, last.text);
  assert.ok(got.asks.length >= 2, `the check took longer than one bound here, so the wizard saw pending first (${got.asks.length} asks)`);
  for (const a of got.asks) assert.ok(a.ms < answerMs + 2500, `an ask took ${a.ms} ms, the bound is ${answerMs} ms`);
  for (const a of got.asks.slice(0, -1)) assert.deepEqual(a.data.pending, ['the tables you picked'], a.text);
  // one check for every ask: each table's policy is read once and the App's ACL once, not once per ask
  const policies = got.calls.filter((c) => path(c).startsWith('/api/2.1/unity-catalog/policies/')).length;
  assert.equal(policies, 5000, `${policies} policy reads over ${got.asks.length} asks`);
  assert.equal(got.calls.filter((c) => path(c) === '/api/2.0/permissions/apps/inspire').length, 1);
  // the next step's ask reuses the clear answer at once (REQ-803's 60 s), with no second check
  assert.equal(got.again.status, 200, got.again.text);
  assert.ok(!got.again.data.check_pending && got.again.ms < 1000, got.again.text);
  assert.equal(got.calls.filter((c) => path(c).startsWith('/api/2.1/unity-catalog/policies/')).length, 5000);
});

test('REQ-793: a pending 5,000-table check still ends with the policied-table refusal once it settles', async () => {
  const big = Array.from({ length: 5000 }, (_v, i) => `c.s${i % 100}.t${i}`);
  const picked = Array.from({ length: 100 }, (_v, i) => `c.s${i}`).join(',');
  const got = await askUntilSettled({ tables: big, scope: picked, layout: true, policied: [big[4321]], latency: { rest: 150, sql: 900 } }, 1500);
  const last = got.asks[got.asks.length - 1];
  assert.ok(got.asks.length >= 2, `${got.asks.length} asks`);
  assert.equal(last.status, 403, last.text);
  assert.match(last.text, /row filter|column mask/i, last.text);
});

// REQ-793 (C65-RUNLAUNCH-SYNC): POST /api/run answers within the same bound as the check. A slow scope answers `launch_pending` with the run's id, the launch
// goes on in the background, and the same ask joins it (one run), ending with the run id. A small scope still launches directly.
async function askLaunch(opts, answerMs) {
  const workspace = await fakeWorkspace(workspaceFor(opts, { personGets: [] }), { delay: (c) => (path(c) === '/api/2.0/sql/statements' ? opts.latency.sql : opts.latency.rest) });
  const inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: '/Shared/inspire/dbx_inspire_ai_agent', ...APP_ENV, DATABRICKS_APP_NAME: 'inspire',
    INSPIRE_RUN_CHECK_ANSWER_MS: String(answerMs) });
  const asks = [];
  try {
    const body = JSON.stringify({ params: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': opts.scope } });
    for (let i = 0; i < 60; i += 1) {
      const sent = Date.now();
      const resp = await fetch(`${inspire.url}/api/run`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...SIGNED_IN }, body });
      const data = await resp.json();
      asks.push({ ms: Date.now() - sent, status: resp.status, data, text: JSON.stringify(data) });
      if (!data.launch_pending) break;
    }
    return { asks, calls: workspace.calls };
  } finally {
    await inspire.stop();
    await workspace.close();
  }
}

test('REQ-793: POST /api/run on a slow scope answers launch_pending with the run id inside the bound, then the same ask ends with one run', async () => {
  const many = Array.from({ length: 600 }, (_v, i) => `c.s${i % 20}.t${i}`);
  const picked = Array.from({ length: 20 }, (_v, i) => `c.s${i}`).join(',');
  const got = await askLaunch({ tables: many, scope: picked, layout: true, latency: { rest: 150, sql: 900 } }, 1000);
  const last = got.asks[got.asks.length - 1];
  assert.ok(got.asks.length >= 2, `${got.asks[0].ms}ms ${got.asks[0].text.slice(0,300)} the launch took longer than one bound, so the wizard saw pending first (${got.asks.length} asks)`);
  for (const a of got.asks) assert.ok(a.ms < 3500, `an ask took ${a.ms} ms, the bound is 1000 ms`);
  assert.equal(got.asks[0].data.launch_pending, true, got.asks[0].text);
  assert.ok(got.asks[0].data.pending_id, 'the pending answer names the launch');
  assert.equal(new Set(got.asks.filter((a) => a.data.launch_pending).map((a) => a.data.pending_id)).size, 1, 'every ask joins the same launch');
  assert.equal(last.status, 200, last.text);
  assert.ok(last.data.run_id && !last.data.launch_pending, last.text);
  assert.equal(got.calls.filter((c) => /jobs\/run-now|jobs\/runs\/submit/.test(path(c))).length, 1, 'one run for every ask');
});

test('REQ-793: POST /api/run on a small scope still launches directly', async () => {
  const got = await launch({ route: '/api/run' });
  assert.equal(got.status, 200, got.text);
  assert.ok(got.data.run_id && !got.data.launch_pending, got.text);
});

// C65-CLS5K (REQ-793), the live walk on a 5,000-table pick: every ask answered pending after 20.01 s (the answer budget is 15 s) and the check never
// settled inside the walk's 120 s, so Next stayed off on Classify. Measured on a live workspace: a policy read 0.31-0.34 s (no 429 at 128 wide), a
// LIMIT 0 probe statement 1.1-2.8 s for 50 tables and 3.4 s for 500. The model here: REST 320 ms, a statement 1 s + 4.6 ms per table, and the
// warehouse runs 4 of the check's statements at once (the wizard's listings and Classify use the rest). The check made 100 probe statements per
// reader one after another phase, and read 4,900 policies before the App's probe started: about 90 s here. Now every ask answers inside 15 s with
// the default bound and the check settles inside 45 s, still probing every table as the person and as the App and reading every table's policies.
function loadedWarehouse({ rest = 320, statementMs = 1000, perTableMs = 4.6, slots = 4 } = {}) {
  const free = Array(slots).fill(0);
  return (call) => {
    if (path(call) !== '/api/2.0/sql/statements') return rest;
    const branches = (String((call.body && call.body.statement) || '').match(/SELECT 1 FROM/g) || []).length || 1;
    const now = Date.now();
    const i = free.indexOf(Math.min(...free));
    free[i] = Math.max(now, free[i]) + statementMs + perTableMs * branches;
    return free[i] - now;
  };
}

test('C65-CLS5K2: at live latencies on a loaded warehouse a 5,000-table run check answers every ask inside 15 s and settles inside 45 s, checking every table', async (t) => {
  const big = Array.from({ length: 5000 }, (_v, i) => `c.s${i % 100}.t${i}`);
  const picked = Array.from({ length: 100 }, (_v, i) => `c.s${i}`).join(',');
  const started = Date.now();
  const got = await askUntilSettled({ tables: big, scope: picked, layout: true, latency: {}, delay: loadedWarehouse() }, 0);
  const settledMs = Date.now() - started;
  const last = got.asks[got.asks.length - 1];
  t.diagnostic(`asks ${got.asks.map((x) => x.ms).join(', ')} ms; settled after ${settledMs} ms`);
  for (const a of got.asks) assert.ok(a.ms < 15000, `an ask took ${a.ms} ms; the wizard's answer budget is 15 s (${got.asks.map((x) => x.ms).join(', ')})`);
  assert.equal(last.status, 200, last.text);
  assert.ok(!last.data.check_pending, `still pending after ${got.asks.length} asks: ${last.text}`);
  assert.ok(settledMs < 45000, `the check settled after ${settledMs} ms over ${got.asks.length} asks; Next waits for it`);
  // nothing is skipped to get there: every table is probed by the person and by the App, and every table's policies are read
  const probed = (token) => new Set(got.calls.filter((c) => path(c) === '/api/2.0/sql/statements' && c.token === token)
    .flatMap((c) => [...String((c.body && c.body.statement) || '').matchAll(/SELECT 1 FROM `c`\.`(s\d+)`\.`(t\d+)`/g)].map((m) => `c.${m[1]}.${m[2]}`)));
  const tokens = [...new Set(got.calls.filter((c) => path(c) === '/api/2.0/sql/statements').map((c) => c.token))];
  const full = tokens.filter((t) => big.every((n) => probed(t).has(n)));
  assert.ok(full.length >= 2, `${full.length} readers probed all 5,000 tables (person and App needed)`);
  assert.equal(got.calls.filter((c) => path(c).startsWith('/api/2.1/unity-catalog/policies/')).length, 5000);
});
