import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync as readSrc } from 'node:fs';
import { STEPS, REQUIRED, planProblems, runPlan, timeoutDetail } from '../lifecyclePlan.mjs';
const ok = (s) => ({ asserted: s.asserts, detail: 'ok' });
const handlers = Object.fromEntries(STEPS.map((s) => [s.id, async () => ok(s)]));

test('must keep: the shipped plan is complete and covers install, discovery, goals, jobs, vibe change, app works, uninstall', () => {
  assert.deepEqual(planProblems(STEPS), []);
  assert.equal(REQUIRED.length, 11);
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
  assert.deepEqual(rows.map((r) => r.rag), ['PASS', 'PASS', 'FAIL', 'BLOCKED', 'BLOCKED', 'BLOCKED', 'BLOCKED', 'BLOCKED', 'BLOCKED', 'BLOCKED', 'BLOCKED']);
  const thrown = await runPlan(STEPS, { ...handlers, 'L02-discovery': async () => { throw new Error('boom'); } });
  assert.match(thrown[1].failures[0], /threw: boom/);
  const { 'L05-vibe': _gone, ...rest } = handlers;
  assert.match((await runPlan(STEPS, rest))[5].failures[0], /no handler for L05-vibe/);
});
test('runPlan: an assertion the handler did not check is a FAIL (a step cannot pass by checking less)', async () => {
  const rows = await runPlan(STEPS, { ...handlers, 'L05-vibe': async () => ({ asserted: ['versionAdvanced'] }) });
  assert.equal(rows[5].rag, 'FAIL');
  assert.match(rows[5].failures[0], /assertion jobsSucceeded was not checked/);
});
test('every plan step has a live handler in lifecycle.mjs (a step added to the plan without a handler is caught)', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  for (const s of STEPS) assert.ok(src.includes(`async '${s.id}'(`), `no handler for ${s.id}`);
});
test('REQ-800: the discovery launch uses the agent widget names (01_uc_metadata carries the tables; no invented keys)', async () => {
  const { discoveryParams } = await import('../lifecyclePlan.mjs');
  const p = discoveryParams({ business: 'Lifecycle check', db: 'main.lc', tables: ['main.s.a', 'main.s.b'], out: '/Workspace/x' });
  assert.equal(p['01_uc_metadata'], 'main.s.a,main.s.b');
  assert.equal(p['02_inspire_database'], 'main.lc');
  assert.equal(p['15_operation'], 'Discover Use Cases');
  assert.equal(p['00_business_name'], 'Lifecycle check');
  assert.equal(p['11_generation_path'], '/Workspace/x');
  for (const k of Object.keys(p)) assert.match(k, /^\d\d_/, `${k} is not an agent widget name`);
});
test('REQ-800: a launch that answers 202 starting is followed by its launch id until the run id arrives', async () => {
  const { followLaunch } = await import('../lifecyclePlan.mjs');
  const polls = [];
  const answers = [{ status: 202, ok: true, json: { state: 'starting', launch_id: 'L1' } }, { status: 200, ok: true, json: { run_id: 42 } }];
  const got = await followLaunch({ status: 202, ok: true, json: { state: 'starting', launch_id: 'L1', launch_pending: true } },
    async (p) => { polls.push(p); return answers.shift(); }, { pollMs: 0 });
  assert.deepEqual(polls, ['/api/run/launch/L1', '/api/run/launch/L1']);
  assert.equal(got.json.run_id, 42);
  const direct = await followLaunch({ status: 200, ok: true, json: { run_id: 7 } }, async () => { throw new Error('no poll'); }, { pollMs: 0 });
  assert.equal(direct.json.run_id, 7);
});
test('REQ-800: a launch that never leaves starting gives up with the last answer', async () => {
  const { followLaunch } = await import('../lifecyclePlan.mjs');
  const st = { status: 202, ok: true, json: { state: 'starting', launch_id: 'L1' } };
  const got = await followLaunch(st, async () => st, { pollMs: 0, maxMs: 5 });
  assert.equal(got.json.state, 'starting');
});
test('REQ-800: lifecycle.mjs launches the discovery run through followLaunch', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8'), /followLaunch\(/);
});

test('snapshotLogLines keeps only the metadata snapshot warnings, newest last', async () => {
  const { snapshotLogLines } = await import('../lifecyclePlan.mjs');
  const text = 'a\nmetadata snapshot: one\nb\nmetadata snapshot: two\n';
  assert.deepEqual(snapshotLogLines(text, 1), ['metadata snapshot: two']);
  assert.deepEqual(snapshotLogLines(''), []);
});

test('REQ-800: the discovery launch body carries warehouse_id like the frontend, and lifecycle.mjs uses it', async () => {
  const { launchBody } = await import('../lifecyclePlan.mjs');
  const b = launchBody({ db: 'c.s', tables: ['a.b.c'], out: '/o', warehouse: 'W1' });
  assert.equal(b.warehouse_id, 'W1');
  assert.equal(b.params['02_inspire_database'], 'c.s');
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8'), /launchBody\(/);
});

test('REQ-800: the use case to build is the id the discovered session holds, not a guessed N01-U01', async () => {
  const { firstUseCaseId } = await import('../lifecyclePlan.mjs');
  assert.equal(firstUseCaseId({ usecases: [{ id: 'N03-U02' }, { id: 'N01-U05' }] }), 'N03-U02');
  assert.equal(firstUseCaseId({ use_cases: [{ use_case_id: 'X1' }] }), 'X1');
  assert.equal(firstUseCaseId([{ id: 'A-1' }]), 'A-1');
  assert.equal(firstUseCaseId({ usecases: [] }), '');
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.match(src, /firstUseCaseId\(/);
  assert.doesNotMatch(src, /a\.uc \|\| 'N01-U01'/);
});

test('REQ-800: a use case another walker already queued (409 "spec vN is still <active>") is skipped; the walk builds on the next use case of its own session', async () => {
  const { takenByAnotherBuild, submitOnFreeUseCase, useCaseIds } = await import('../lifecyclePlan.mjs');
  const taken = { status: 409, ok: false, text: '', json: { error: 'spec v1 is still queued; your edit applies after the current run' } };
  assert.equal(takenByAnotherBuild(taken), true);
  assert.equal(takenByAnotherBuild({ status: 409, ok: false, json: { error: 'spec v1 is still filling; x' } }), true);
  assert.equal(takenByAnotherBuild({ status: 404, ok: false, json: { error: 'No use case X in this session.' } }), false);
  assert.equal(takenByAnotherBuild({ status: 409, ok: false, json: { error: 'v2 was built after the version you edited (v1)' } }), false);
  assert.deepEqual(useCaseIds({ usecases: [{ id: 'A' }, { use_case_id: 'B' }, {}] }), ['A', 'B']);
  const sent = [];
  const got = await submitOnFreeUseCase(['A', 'B', 'C'], async (id) => { sent.push(id); return id === 'A' ? taken : { status: 200, ok: true, json: {} }; });
  assert.deepEqual(sent, ['A', 'B']);
  assert.equal(got.id, 'B');
  const none = await submitOnFreeUseCase(['A'], async () => taken);
  assert.equal(none.id, '');
  assert.equal(none.r.status, 409);
  const other = await submitOnFreeUseCase(['A', 'B'], async () => ({ status: 404, ok: false, json: {} }));
  assert.equal(other.id, '');
  assert.equal(other.r.status, 404);
  assert.equal((await submitOnFreeUseCase([], async () => taken)).id, '');
});
test('REQ-800: lifecycle.mjs builds through submitOnFreeUseCase and follows the submit launch', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.match(src, /submitOnFreeUseCase\(/);
  assert.match(src, /followLaunch\(await api\('POST', `\/api\/inspire\/implement\/submit/);
});
test('REQ-800: L03 takes the walk\'s own discovery session by its business name and waits until it is finished', async () => {
  const { ownSession, sessionFinished } = await import('../lifecyclePlan.mjs');
  const list = [{ session_id: 1, business_name: 'Other walker', processing_status: 'running', completed_percent: 1 }, { session_id: 2, business_name: 'Lifecycle check abc', processing_status: 'done', completed_percent: 100 }];
  assert.equal(String(ownSession(list, 'Lifecycle check abc').session_id), '2');
  assert.equal(ownSession(list, 'Lifecycle check zzz'), null);
  assert.equal(ownSession([], 'x'), null);
  assert.equal(sessionFinished({ processing_status: 'done', completed_percent: 100 }), true);
  assert.equal(sessionFinished({ processing_status: 'running', completed_percent: 1 }), false);
  assert.equal(sessionFinished({ processing_status: 'failed', completed_percent: 40 }), true);
  // REQ-1469: the notebook writes status 'ready' on every progress flush, so 'ready' below 100% is mid-run, not finished (the walk read 0 use cases 14 min early).
  assert.equal(sessionFinished({ processing_status: 'ready', completed_percent: 12 }), false);
  assert.equal(sessionFinished({ processing_status: 'ready', completed_percent: 100 }), true);
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.match(src, /ownSession\(/);
  assert.doesNotMatch(src, /s\[0\] \|\| \{\}\)\.session_id/);
});

test('REQ-1479: a walk that created an App deletes it even when an earlier step failed (the uninstall is not left BLOCKED with the App alive)', async () => {
  const calls = [];
  const cleanup = async () => { calls.push('cleanup'); };
  const red = { ...handlers, 'L04-build': async () => ({ failures: ['build failed'] }) };
  const rows = await runPlan(STEPS, red, { appSubmitted: true }, { cleanup });
  assert.deepEqual(calls, ['cleanup']);
  assert.equal(rows.at(-1).cleanup, 'deleted');
  // a failed cleanup is reported on the row, never swallowed
  const bad = await runPlan(STEPS, red, { appSubmitted: true }, { cleanup: async () => { throw new Error('refused'); } });
  assert.match(bad.at(-1).cleanup, /failed: refused/);
  // nothing was created: no cleanup; a passing uninstall: no second cleanup
  await runPlan(STEPS, red, { appSubmitted: false }, { cleanup });
  await runPlan(STEPS, handlers, { appSubmitted: true }, { cleanup });
  assert.deepEqual(calls, ['cleanup']);
});

test('REQ-515 must fail before: a build timeout names the last status it saw', () => {
  assert.match(timeoutDetail('first build', { status: 'building', spec_version: 1 }), /timed out waiting for first build; last status: .*"building"/);
  assert.match(timeoutDetail('first build', null), /last status: none read/);
});

test('REQ-515 must fail before: a 401 on a poll is named at once; the walk reads the refreshed token file', async () => {
  const { authLost } = await import('../lifecyclePlan.mjs');
  const { currentToken } = await import('../walkToken.mjs');
  assert.match(authLost({ status: 401, text: '' }), /walk token refused \(401\)/);
  assert.equal(authLost({ status: 200, text: '{}' }), '');
  assert.equal(currentToken({ WALK_TOKEN: 'old', WALK_TOKEN_FILE: '/f' }, () => 'new\n'), 'new');
  assert.equal(currentToken({ WALK_TOKEN: 'old', WALK_TOKEN_FILE: '/f' }, () => { throw new Error('x'); }), 'old');
  assert.equal(currentToken({ WALK_TOKEN: 'old' }), 'old');
});

// REQ-189: L06 judged the vibe from implement/app-look, the wizard's static look catalog, which never holds a vibe. The built App is judged from the status body's app_status.
test('REQ-189 must fix: appServedVerdict needs a running App whose deployment succeeded on the vibe version', async () => {
  const { appServedVerdict } = await import('../lifecyclePlan.mjs');
  const ok = { app_status: { ok: true, app_state: 'RUNNING', deployment_state: 'SUCCEEDED', spec_version: 2 } };
  assert.deepEqual(appServedVerdict(ok, 2), []);
  assert.equal(appServedVerdict({ app_status: { ...ok.app_status, spec_version: 1 } }, 2).length, 1);
  assert.equal(appServedVerdict({ app_status: { ...ok.app_status, app_state: 'CRASHED' } }, 2).length, 1);
  assert.equal(appServedVerdict({ app_status: { ...ok.app_status, deployment_state: 'FAILED' } }, 2).length, 1);
  assert.equal(appServedVerdict({ app_status: { ok: false, error: 'the App no longer exists' } }, 2).length, 1);
  assert.equal(appServedVerdict({}, 2).length, 1);
});

// REQ-189: a failed build was reported as the first 300 characters of the status body, which is the spec, so the cause was never visible.
test('REQ-189 must fix: buildFailureDetail names the failure messages, never the spec', async () => {
  const { buildFailureDetail } = await import('../lifecyclePlan.mjs');
  const body = { latest: { status: 'failed', status_message: 'job 7 failed: TABLE_OR_VIEW_NOT_FOUND', spec_json: { config: { ai_endpoint: '' } } }, runs: { runs: [{ state: 'FAILED', state_message: 'cluster quota' }] } };
  const d = buildFailureDetail(body);
  assert.match(d, /TABLE_OR_VIEW_NOT_FOUND/);
  assert.match(d, /cluster quota/);
  assert.doesNotMatch(d, /ai_endpoint/);
  assert.equal(buildFailureDetail({ status: 'failed' }), 'no failure message in the status body (status failed)');
});

test('REQ-231 must fail: a cancelled build is caught by the walk; a running or ready build is not', async () => {
  const { buildCancelled } = await import('../lifecyclePlan.mjs');
  assert.equal(buildCancelled({ status: 'failed', latest: { state: { result_state: 'CANCELED', state_message: 'Run cancelled by user' } } }), true);
  assert.equal(buildCancelled({ status: 'cancelled' }), true);
  assert.equal(buildCancelled({ status: 'filling', state_message: 'Run canceled' }), true);
  assert.equal(buildCancelled({ status: 'ready' }), false);
  assert.equal(buildCancelled({ status: 'building', latest: { state: { result_state: 'SUCCESS' } } }), false);
  assert.equal(buildCancelled(null), false);
});

import { TABLES_STEP, tablesVerdict, tablesPath, finalCutVerdict } from '../lifecyclePlan.mjs';
test('REQ-AUD-09: an install that lists no table fails the tables step and one that lists tables passes', () => {
  assert.equal(TABLES_STEP.id, 'L00-tables');
  assert.equal(tablesVerdict({ tables: [] }).rag, 'FAIL');
  assert.equal(tablesVerdict({}).rag, 'FAIL');
  assert.equal(tablesVerdict({ tables: [{ name: 'a' }] }).rag, 'PASS');
  assert.equal(tablesVerdict([{ name: 'a' }]).rag, 'PASS');
});
test('REQ-AUD-09: the final cut passes only when tables and every plan step passed', () => {
  const pass = REQUIRED.map((id) => ({ id, rag: 'PASS' }));
  const tables = [{ id: 'L00-tables', rag: 'PASS' }];
  assert.equal(finalCutVerdict(pass, tables).rag, 'PASS');
  assert.deepEqual(finalCutVerdict(pass.slice(1), tables).failures, [`${REQUIRED[0]} did not run`]);
  assert.match(finalCutVerdict(pass.map((r, i) => (i === 3 ? { ...r, rag: 'BLOCKED' } : r)), tables).failures.join(), /is BLOCKED/);
  assert.match(finalCutVerdict(pass, [{ id: 'L00-tables', rag: 'FAIL' }]).failures.join(), /L00-tables is FAIL/);
});
test('REQ-1637: a red job step names the status answer and the run states, and one helper builds it', () => {
  const src = readSrc(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.match(src, /const jobsBad = /);
  assert.doesNotMatch(src, /\['a job run failed'\]/);
});

test('L00 lists the source schema of the first table through the picker route, not the implement settings route', () => {
  assert.equal(tablesPath(['cat.sch.t1', 'cat.sch.t2'], 'wh1'), '/api/tables/cat/sch?warehouse_id=wh1');
  assert.equal(tablesPath(['a b.s-1.t'], ''), '/api/tables/a%20b/s-1?warehouse_id=');
  assert.equal(tablesPath([], 'w'), '');
});
