import test from 'node:test'; import assert from 'node:assert/strict';
import { STEPS, REQUIRED, planProblems, runPlan, firstUseCaseId, jobRunVerdict, builtAppUrl, scriptSrcs, featureServed, buildFailure } from '../lifecyclePlan.mjs';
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

// REQ-189: the notebook reads numbered widgets; a discovery launch with plain names ("tables", "catalogs") reached it with no UC metadata ("UC Metadata is required").
import { discoveryParams } from '../lifecyclePlan.mjs';
test('must fail: the discovery launch sends the notebook widget keys, never plain names', () => {
  const p = discoveryParams({ business: 'B', db: 'c.s', tables: ['c.s.t1', 'c.s.t2'], out: '/Workspace/x' });
  assert.equal(p['01_uc_metadata'], 'c.s.t1,c.s.t2');
  assert.equal(p['02_inspire_database'], 'c.s');
  assert.equal(p['15_operation'], 'Discover Use Cases');
  assert.equal(p['00_business_name'], 'B');
  assert.equal(p['11_generation_path'], '/Workspace/x');
  for (const k of ['tables', 'catalogs', 'inspire_database', 'operation_mode', 'generation_path', 'warehouse_id']) assert.equal(k in p, false, `plain key ${k} is not a widget`);
});

// REQ-189: /api/run answers 202 { launch_pending } while the workspace is slow; the wizard asks again with the same body (joins the launch). A walker that took 202 as the answer failed L02 with no run.
import { launchRun } from '../lifecyclePlan.mjs';
test('must fail: a pending launch (202 launch_pending) is asked again until the run id arrives, never taken as the answer', async () => {
  const seq = [{ status: 202, ok: true, json: { state: 'starting', launch_pending: true, retry_after_ms: 3000 } }, { status: 202, ok: true, json: { launch_pending: true } }, { status: 200, ok: true, json: { run_id: 42 } }];
  let n = 0; const waits = [];
  const r = await launchRun(async () => seq[n++], { sleep: async (ms) => waits.push(ms) });
  assert.equal(r.json.run_id, 42); assert.equal(n, 3); assert.deepEqual(waits, [3000, 3000]);
});
test('launchRun: a refusal is returned at once and a launch that never leaves pending gives up with the last answer', async () => {
  let n = 0;
  assert.equal((await launchRun(async () => { n++; return { status: 500, ok: false, json: {} }; }, { sleep: async () => {} })).status, 500); assert.equal(n, 1);
  n = 0;
  const r = await launchRun(async () => { n++; return { status: 202, ok: true, json: { launch_pending: true } }; }, { sleep: async () => {}, tries: 4 });
  assert.equal(n, 4); assert.equal(r.status, 202);
});

test('must fail: the build step uses the id of a use case the discovery found, never a guessed one (REQ-189)', () => {
  assert.equal(firstUseCaseId({ usecases: [{ id: 'N03-U02', No: 'N03-U02' }, { id: 'N03-U03' }] }), 'N03-U02');
  assert.equal(firstUseCaseId({ use_cases: [{ No: 'N07-U01' }] }), 'N07-U01');
  assert.equal(firstUseCaseId([{ id: 'A1' }]), 'A1');
  assert.equal(firstUseCaseId({ usecases: [] }), '');
  assert.equal(firstUseCaseId({}), '');
});

// REQ-189: a walk longer than the OAuth token lifetime must keep calling the App; the job refreshes the token file and the walk re-reads it per call.
import { walkToken } from '../lifecyclePlan.mjs';
test('must fix: walkToken re-reads the refreshed token file on every call, falls back to WALK_TOKEN', () => {
  let file = 'tok-1';
  const read = () => file;
  const env = { WALK_TOKEN: 'start', WALK_TOKEN_FILE: '/x' };
  assert.equal(walkToken(env, read), 'tok-1');
  file = 'tok-2\n';
  assert.equal(walkToken(env, read), 'tok-2');
  assert.equal(walkToken({ WALK_TOKEN: 'start' }, read), 'start');
  assert.equal(walkToken(env, () => { throw new Error('gone'); }), 'start');
});

test('must fix: the job verdict reads finished runs from the status body, not the active-only live list (REQ-189)', () => {
  assert.deepEqual(jobRunVerdict({ runs: { ok: true, runs: [{ state: 'SUCCESS' }] } }), { bad: false, seen: true, why: 'SUCCESS' });
  assert.equal(jobRunVerdict({ runs: { ok: true, runs: [{ state: 'SUCCESS' }, { state: 'FAILED' }] } }).bad, true);
  assert.equal(jobRunVerdict({ runs: { ok: true, runs: [] } }).seen, false);
  assert.equal(jobRunVerdict({ runs: { ok: false, error: 'HTTP 403', runs: [] } }).bad, true);
  assert.equal(jobRunVerdict({}).bad, true);
});

test('must fix: L06 reads the built App itself, not the static App-look catalog (REQ-189)', () => {
  assert.equal(builtAppUrl('https://walk-app-3642885996758754.14.azure.databricksapps.com', 'lifecycle-abc'), 'https://lifecycle-abc-3642885996758754.14.azure.databricksapps.com');
  assert.equal(builtAppUrl('', 'x'), '');
  assert.deepEqual(scriptSrcs('<script type="module" src="/assets/index-1.js"></script><script src="b.js"></script>'), ['/assets/index-1.js', 'b.js']);
  assert.equal(featureServed(['<html></html>', 'var a="Risk score"'], 'Risk'), true);
  assert.equal(featureServed(['<html></html>', ''], 'Risk'), false);
  assert.equal(featureServed([], 'Risk'), false);
});

test('must fix: a failed build reports its status message, not the spec JSON (REQ-189)', () => {
  const text = 'go/inspire build diagnostics\nBuild status: failed\nBuild run id: 7\nPreview run id: 9\nStatus message: App not published: 429 Too Many Requests\nOther: x';
  const f = buildFailure({ text });
  assert.match(f, /Status message: App not published: 429 Too Many Requests/);
  assert.match(f, /Build run id: 7/);
  assert.equal(buildFailure({}), 'no diagnostics text');
});
