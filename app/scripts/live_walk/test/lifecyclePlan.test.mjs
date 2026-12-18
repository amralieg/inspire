import test from 'node:test'; import assert from 'node:assert/strict';
import { STEPS, REQUIRED, planProblems, runPlan, discoveryParams, postJoined, grantResultsFolder } from '../lifecyclePlan.mjs';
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

test('must fail before the fix: discovery params use the notebook widget names, never catalogs/tables/operation_mode', () => {
  const p = discoveryParams({ business: 'B', db: 'c.s', wh: 'w1', tables: ['c.s.t1', 'c.s.t2'], out: '/x' });
  assert.equal(p['01_uc_metadata'], 'c.s.t1,c.s.t2');
  assert.equal(p['15_operation'], 'Discover Use Cases');
  assert.equal(p['02_inspire_database'], 'c.s');
  assert.equal(p['00_business_name'], 'B');
  for (const k of ['catalogs', 'tables', 'operation_mode', 'inspire_database', 'generation_path']) assert.ok(!(k in p), k);
});

test('must fail before the fix: a 202 launch_pending is asked again and the walk takes the run id of the joined launch', async () => {
  let n = 0;
  const r = await postJoined(async () => (++n < 3 ? { status: 202, json: { launch_pending: true, retry_after_ms: 1 } } : { status: 200, ok: true, json: { run_id: 7 } }), { sleep: async () => {} });
  assert.equal(n, 3); assert.equal(r.json.run_id, 7);
  assert.equal((await postJoined(async () => ({ status: 500, json: {} }), { sleep: async () => {} })).status, 500);
});

test('must fail before the fix: the results folder is granted to the App SP before discovery (403 otherwise); no --app-sp means no grant', async () => {
  const calls = [];
  await grantResultsFolder({ 'app-sp': 'sp1', out: '/Workspace/r' }, async (x) => calls.push(x));
  await grantResultsFolder({ 'app-sp': 'sp1', out: '/Workspace/r', 'grant-folder': '/Workspace/g' }, async (x) => calls.push(x));
  assert.equal(await grantResultsFolder({ out: '/Workspace/r' }, async () => assert.fail('no grant without --app-sp')), null);
  assert.deepEqual(calls, [{ appSp: 'sp1', folder: '/Workspace/r' }, { appSp: 'sp1', folder: '/Workspace/g' }]);
});
