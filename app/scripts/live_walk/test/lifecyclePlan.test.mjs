import test from 'node:test'; import assert from 'node:assert/strict';
import { STEPS, REQUIRED, planProblems, runPlan, discoveryParams } from '../lifecyclePlan.mjs';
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

test('REQ-189 must fail: the discovery launch body only uses widget names the notebook reads, and carries the tables', async () => {
  const { readFileSync } = await import('node:fs');
  const lib = readFileSync(new URL('../../../agent/agent/inspire_lib.py', import.meta.url), 'utf8');
  const widgets = new Set([...lib.matchAll(/dbutils\.widgets\.(?:text|dropdown|combobox|multiselect)\(\s*"(\d\d_[a-z_]+)"/g)].map((m) => m[1]));
  const p = discoveryParams({ business: 'B', database: 'c.s', tables: ['c.s.t1', 'c.s.t2'], out: '/x' });
  for (const k of Object.keys(p)) assert.ok(widgets.has(k), `${k} is not a notebook widget`);
  assert.equal(p['01_uc_metadata'], 'c.s.t1,c.s.t2');
  assert.equal(p['15_operation'], 'Discover Use Cases');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.ok(src.includes('discoveryParams(') && src.includes('launch_pending'), 'L02 must use discoveryParams and re-ask on a 202 launch_pending');
});

test('REQ-189 must fail: the walk builds a use case the session really has, not a hardcoded id', async () => {
  const { readFileSync } = await import('node:fs');
  const plan = await import('../lifecyclePlan.mjs');
  assert.equal(typeof plan.firstUseCaseId, 'function', 'lifecyclePlan.mjs must export firstUseCaseId');
  assert.equal(plan.firstUseCaseId([{ id: 'N02-U03' }, { id: 'N01-U01' }]), 'N02-U03');
  assert.equal(plan.firstUseCaseId([{ use_case_id: 'X1' }]), 'X1');
  assert.equal(plan.firstUseCaseId([]), '');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.ok(!src.includes("'N01-U01'") || src.includes('firstUseCaseId('), 'no hardcoded default use case id');
  assert.ok(!/uc: a\.uc \|\| 'N01-U01'/.test(src), 'ctx.uc must not default to a hardcoded id');
  assert.ok(src.includes('ctx.uc = a.uc || firstUseCaseId('), 'L03 must pick the session use case');
});

test('REQ-189 must fail: L04 waits for the build discovery started and submits only when there is none', async () => {
  const { readFileSync } = await import('node:fs');
  const plan = await import('../lifecyclePlan.mjs');
  assert.equal(typeof plan.firstBuildAction, 'function', 'lifecyclePlan.mjs must export firstBuildAction');
  for (const st of ['queued', 'filling', 'previewing', 'building_outputs', 'checking']) assert.equal(plan.firstBuildAction(st, 1), 'wait', st);
  assert.equal(plan.firstBuildAction('ready', 1), 'built');
  assert.equal(plan.firstBuildAction('ready_with_warnings', 2), 'built');
  assert.equal(plan.firstBuildAction('', 0), 'submit');
  assert.equal(plan.firstBuildAction('failed', 1), 'submit');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.ok(src.includes('firstBuildAction('), 'L04 must ask firstBuildAction before it submits');
});

test('REQ-189 must fail: the walk takes the newest session, never the first in the list', async () => {
  const { readFileSync } = await import('node:fs');
  const plan = await import('../lifecyclePlan.mjs');
  assert.equal(typeof plan.newestSessionId, 'function', 'lifecyclePlan.mjs must export newestSessionId');
  assert.equal(plan.newestSessionId([{ session_id: '1797664059580692961' }, { session_id: '179766533353713591' }]), '179766533353713591', 'an 18-digit id made later beats a 19-digit one made earlier');
  assert.equal(plan.newestSessionId([{ session_id: '1797665333537135910' }, { session_id: '179766533353713591' }]), '1797665333537135910');
  assert.equal(plan.newestSessionId([]), '');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.ok(src.includes('newestSessionId(s)') && !src.includes('(s[0] || {}).session_id'), 'L03 must use newestSessionId');
});
