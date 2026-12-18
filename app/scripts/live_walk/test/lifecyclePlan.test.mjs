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

import { discoveryParams } from '../lifecyclePlan.mjs';
test('REQ-1469 must fail before: the discovery run params use the numbered keys the App reads, so the UC metadata is never empty', () => {
  const p = discoveryParams({ db: 'c.s', tables: ['c.f.t1', 'c.f.t2'], out: '/Workspace/x' });
  assert.equal(p['01_uc_metadata'], 'c.f.t1,c.f.t2');
  assert.equal(p['02_inspire_database'], 'c.s');
  assert.equal(p['15_operation'], 'Discover Use Cases');
  assert.equal(p['11_generation_path'], '/Workspace/x');
  assert.equal(p.tables, undefined);
  assert.equal(p.catalogs, undefined);
});

import { launchRun } from '../lifecyclePlan.mjs';
test('REQ-1469 must fail before: a launch_pending 202 is asked again with the same body until the run id arrives, never recorded as a failure', async () => {
  const answers = [
    { status: 202, ok: true, json: { launch_pending: true, pending_id: 'p1' }, text: '' },
    { status: 202, ok: true, json: { launch_pending: true, pending_id: 'p1' }, text: '' },
    { status: 200, ok: true, json: { run_id: 42 }, text: '' },
  ];
  let n = 0;
  const l = await launchRun(async () => answers[n++], { wait: async () => {} });
  assert.equal(l.json.run_id, 42);
  assert.equal(n, 3);
});
test('REQ-1469: a launch that never leaves launch_pending gives up with the last answer after the bound', async () => {
  const l = await launchRun(async () => ({ status: 202, ok: true, json: { launch_pending: true }, text: 'p' }), { wait: async () => {}, max: 4 });
  assert.equal(l.json.run_id, undefined);
});
