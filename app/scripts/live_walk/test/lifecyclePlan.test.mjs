import test from 'node:test'; import assert from 'node:assert/strict';
import { STEPS, REQUIRED, planProblems, runPlan } from '../lifecyclePlan.mjs';
const ok = (s) => ({ asserted: s.asserts, detail: 'ok' });
const handlers = Object.fromEntries(STEPS.map((s) => [s.id, async () => ok(s)]));

test('must keep: the shipped plan is complete and covers install, discovery, goals, jobs, vibe change, app works, uninstall', () => {
  assert.deepEqual(planProblems(STEPS), []);
  assert.equal(REQUIRED.length, 7);
});
for (const id of REQUIRED) {
  test(`must fail: a plan missing ${id} is caught`, () => {
    assert.deepEqual(planProblems(STEPS.filter((s) => s.id !== id)), [`missing step ${id}`]);
  });
}
test('must fail: a step that asserts nothing, a duplicate and a swapped order are caught', () => {
  assert.match(planProblems(STEPS.map((s, i) => (i === 2 ? { ...s, asserts: [] } : s))).join(), /asserts nothing/);
  assert.match(planProblems([...STEPS, STEPS[0]]).join(), /duplicate step L01-install/);
  assert.match(planProblems([STEPS[1], STEPS[0], ...STEPS.slice(2)]).join(), /out of order/);
});
test('runPlan refuses an incomplete plan', async () => {
  await assert.rejects(runPlan(STEPS.slice(1), handlers), /missing step L01-install/);
});
test('runPlan: all green is PASS on every step', async () => {
  const rows = await runPlan(STEPS, handlers);
  assert.deepEqual(rows.map((r) => r.rag), STEPS.map(() => 'PASS'));
});
test('runPlan: a red step blocks every later step; a throw and a missing handler are FAIL', async () => {
  const rows = await runPlan(STEPS, { ...handlers, 'L03-goals': async () => ({ failures: ['no use cases'] }) });
  assert.deepEqual(rows.map((r) => r.rag), ['PASS', 'PASS', 'FAIL', 'BLOCKED', 'BLOCKED', 'BLOCKED', 'BLOCKED']);
  const thrown = await runPlan(STEPS, { ...handlers, 'L02-discovery': async () => { throw new Error('boom'); } });
  assert.match(thrown[1].failures[0], /threw: boom/);
  const { 'L05-vibe': _gone, ...rest } = handlers;
  assert.match((await runPlan(STEPS, rest))[4].failures[0], /no handler for L05-vibe/);
});
test('runPlan: an assertion the handler did not check is a FAIL (a step cannot pass by checking less)', async () => {
  const rows = await runPlan(STEPS, { ...handlers, 'L05-vibe': async () => ({ asserted: ['versionAdvanced'] }) });
  assert.equal(rows[4].rag, 'FAIL');
  assert.match(rows[4].failures[0], /assertion jobsSucceeded was not checked/);
});
test('every plan step has a live handler in lifecycle.mjs (a step added to the plan without a handler is caught)', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  for (const s of STEPS) assert.ok(src.includes(`async '${s.id}'(`), `no handler for ${s.id}`);
});
test('REQ-1151: the L02 discovery launch sends only notebook widget keys and carries the tables as 01_uc_metadata', async () => {
  const { readFileSync } = await import('node:fs');
  const { discoveryParams } = await import('../lifecyclePlan.mjs');
  const keys = [...readFileSync(new URL('../../../backend/lib/inspireJobParams.js', import.meta.url), 'utf8').match(/INSPIRE_NOTEBOOK_WIDGET_KEYS = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const p = discoveryParams({ business: '', database: 'c.s', tables: ['c.s.t1', 'c.s.t2'], out: '/p' });
  assert.deepEqual(Object.keys(p).filter((k) => !keys.includes(k)), []);
  assert.equal(p['01_uc_metadata'], 'c.s.t1,c.s.t2');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.ok(src.includes('discoveryParams('), 'L02 builds its launch body with discoveryParams');
  assert.ok(!/params: \{ '00_business_name'/.test(src), 'no hand-written launch body left in lifecycle.mjs');
});
test('REQ-1151: a 202 launch-pending start is followed to its run id, not recorded as a failure', async () => {
  const { readFileSync } = await import('node:fs');
  const { followLaunch } = await import('../lifecyclePlan.mjs');
  const seen = [];
  const get = async (p) => { seen.push(p); return seen.length < 3 ? { status: 202, ok: true, json: { state: 'starting', launch_id: 'L1' } } : { status: 200, ok: true, json: { run_id: 42 } }; };
  const r = await followLaunch({ status: 202, ok: true, json: { state: 'starting', launch_id: 'L1', launch_pending: true } }, get, { sleep: async () => {} });
  assert.equal(r.json.run_id, 42);
  assert.deepEqual(seen, ['/api/run/launch/L1', '/api/run/launch/L1', '/api/run/launch/L1']);
  assert.equal((await followLaunch({ status: 200, ok: true, json: { run_id: 7 } }, get)).json.run_id, 7);
  assert.ok(readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8').includes('followLaunch(await api(\'POST\', \'/api/run\''), 'L02 follows the launch');
});
test('REQ-1151: the walk uses the use case id discovery produced, never a hard-coded N01-U01', async () => {
  const { readFileSync } = await import('node:fs');
  const { pickUseCaseId } = await import('../lifecyclePlan.mjs');
  assert.equal(pickUseCaseId([{ id: 'N03-U02' }, { id: 'N01-U01' }]), 'N03-U02');
  assert.equal(pickUseCaseId([{ use_case_id: 'X1' }]), 'X1');
  assert.equal(pickUseCaseId([{ id: 'A' }, { id: 'B' }], 'B'), 'B');
  assert.equal(pickUseCaseId([{ id: 'A' }], 'missing'), 'A');
  assert.equal(pickUseCaseId([]), '');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.ok(!/uc: a\.uc \|\| 'N/.test(src), 'no hard-coded default use case id');
  assert.ok(src.includes('ctx.uc = pickUseCaseId('), 'L03 picks the id from the listed use cases');
});
test('REQ-1151: --mvp-app reuses a granted App name and a build timeout reports the last status it read', async () => {
  const { readFileSync } = await import('node:fs');
  const { mvpAppName, describeBuildStatus } = await import('../lifecyclePlan.mjs');
  assert.equal(mvpAppName('lifecycle-abc'), 'lifecycle-abc');
  assert.match(mvpAppName('', 36 * 36), /^lifecycle-100$/);
  assert.match(describeBuildStatus({ r: { status: 200 }, st: 'failed', ver: 1, body: { latest: { status_message: 'App not published' } } }), /http 200 status "failed" version 1 App not published/);
  assert.equal(describeBuildStatus(null), 'no status read');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.ok(src.includes("mvpAppName(a['mvp-app'])") && !/appName: `lifecycle-\$/.test(src), 'App name comes from mvpAppName');
  assert.ok(src.includes('last read: ${describeBuildStatus(last)}'), 'timeout reports the last read');
});
test('REQ-1151: the walk grades its own discovery session, not the newest session of the shared inspire database', async () => {
  const { readFileSync } = await import('node:fs');
  const { pickWalkSession } = await import('../lifecyclePlan.mjs');
  const out = '/Workspace/x/walks/r12_1';
  const other = { session_id: '3', generation_path: '/Workspace/y/walks/other', tables_str: 'c.s.t' };
  const mine = { session_id: '2', generation_path: out, tables_str: 'c.s.t' };
  assert.equal(pickWalkSession([other, mine, { session_id: '1', generation_path: '' }], out), '2');
  assert.equal(pickWalkSession([other], out), '', 'a foreign session is never taken, the wait goes on');
  assert.equal(pickWalkSession([], out), '');
  assert.equal(pickWalkSession([other, mine], ''), '', 'no results folder means no way to tell, so no guess');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.ok(!/s\[0\]\s*\|\|\s*\{\}\)\.session_id/.test(src), 'L03 no longer takes the first listed session');
});
test('REQ-1151: the walk token is re-read on every call, so a 90 min wait outlives the 1 h OAuth token', async () => {
  const { readFileSync, writeFileSync, mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os'); const { join } = await import('node:path');
  const { currentToken } = await import('../lifecyclePlan.mjs');
  const f = join(mkdtempSync(join(tmpdir(), 'tok')), 't'); writeFileSync(f, 'old\n');
  const env = { WALK_TOKEN: 'minted-at-start', WALK_TOKEN_FILE: f };
  assert.equal(currentToken(env), 'old');
  writeFileSync(f, 'fresh\n');
  assert.equal(currentToken(env), 'fresh', 'a refreshed file wins over the token minted at job start');
  assert.equal(currentToken({ WALK_TOKEN: 'only-env' }), 'only-env');
  assert.equal(currentToken({ WALK_TOKEN: 'e', WALK_TOKEN_FILE: '/nonexistent/x' }), 'e', 'an unreadable file falls back to the env token');
  for (const n of ['lifecycle.mjs', 'walklib.mjs']) {
    const src = readFileSync(new URL('../' + n, import.meta.url), 'utf8');
    assert.ok(!/Bearer \$\{TOKEN\}/.test(src), `${n} sends a fresh token, not the one captured at start`);
  }
  assert.ok(readFileSync(new URL('../walk_job.py', import.meta.url), 'utf8').includes('WALK_TOKEN_FILE'), 'walk_job.py refreshes the token file');
});

test('REQ-1151: a failed build reports its reason, not the first 300 characters of the spec JSON', async () => {
  const { readFileSync } = await import('node:fs');
  const { describeBuildStatus } = await import('../lifecyclePlan.mjs');
  const body = { latest: { spec_json: { pad: 'x'.repeat(2000) }, status_message: 'job 7 failed: no warehouse', error: { code: 'E1' } } };
  const d = describeBuildStatus({ r: { status: 200 }, st: 'failed', ver: 1, body });
  assert.match(d, /job 7 failed: no warehouse/);
  assert.match(d, /E1/);
  assert.ok(d.length < 600 && !d.includes('xxxx'), 'spec_json never floods the line');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.ok(!src.includes('JSON.stringify(s.body).slice'), 'no raw body dump in the failure');
  assert.ok(src.includes('failed: ${describeBuildStatus(s)}'));
});

test('REQ-1151 must fail before the fix: L04 reads job runs from the status body (runs.runs[].state), not from implement/live', async () => {
  const { gradeJobRuns } = await import('../lifecyclePlan.mjs');
  assert.deepEqual(gradeJobRuns({ runs: { ok: true, runs: [{ run_id: 1, state: 'SUCCESS' }] } }).seen, true);
  assert.equal(gradeJobRuns({ runs: { ok: true, runs: [{ state: 'SUCCESS' }, { state: 'FAILED' }] } }).bad, true);
  assert.equal(gradeJobRuns({ runs: { ok: true, runs: [] } }).seen, false);
  assert.equal(gradeJobRuns({ runs: { ok: false, error: 'x', runs: [] } }).bad, true);
  assert.equal(gradeJobRuns({}).bad, true);
});
