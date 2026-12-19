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
test('REQ-080 must fail before: the L02 discovery body names notebook widgets, so the notebook sees the tables', async () => {
  const { discoveryBody } = await import('../lifecyclePlan.mjs');
  const b = discoveryBody({ business: 'X', tables: ['c.s.t1', 'c.s.t2'], database: 'c._inspire', warehouse: 'w1', out: '/o' });
  assert.equal(b.params['01_uc_metadata'], 'c.s.t1,c.s.t2');
  assert.equal(b.params['02_inspire_database'], 'c._inspire');
  assert.equal(b.params['15_operation'], 'Discover Use Cases');
  assert.deepEqual([b.inspire_database, b.warehouse_id], ['c._inspire', 'w1']);
  for (const k of ['catalogs', 'tables', 'operation_mode', 'inspire_database', 'warehouse_id']) assert.ok(!(k in b.params), `${k} reaches no notebook widget`);
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8'), /discoveryBody\(/);
});
test('REQ-080 must fail before: L02 gives the App SP CAN MANAGE on the results folder before it posts /api/run', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  const l02 = src.slice(src.indexOf("async 'L02-discovery'"), src.indexOf("async 'L03-goals'"));
  assert.match(l02, /a\['app-sp'\]/);
  assert.ok(l02.indexOf('grantAppFolder(') > 0 && l02.indexOf('grantAppFolder(') < l02.indexOf("'/api/run'"), 'grant must come before /api/run');
});
test('REQ-080 must fail before: a 202 launch_pending answer is followed by its launch id until the run id arrives', async () => {
  const { followLaunch } = await import('../lifecyclePlan.mjs');
  const seen = [];
  const answers = [{ status: 202, ok: true, json: { state: 'starting', launch_id: 'L1' } }, { status: 200, ok: true, json: { run_id: 77 } }];
  const get = async (p) => { seen.push(p); return answers.shift(); };
  const first = { status: 202, ok: true, json: { state: 'starting', launch_id: 'L1', launch_pending: true, pending_id: 'L1' } };
  const done = await followLaunch(first, get, async () => {}, 10);
  assert.equal(done.json.run_id, 77);
  assert.deepEqual(seen, ['/api/run/launch/L1', '/api/run/launch/L1']);
  const same = await followLaunch({ status: 200, ok: true, json: { run_id: 5 } }, get, async () => {}, 10);
  assert.equal(same.json.run_id, 5);
  await assert.rejects(() => followLaunch(first, async () => ({ status: 202, ok: true, json: { launch_id: 'L1' } }), async () => {}, 3), /still starting/);
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8'), /followLaunch\(/);
});
test('REQ-080 must fail before: L03 takes the use case id from the session rows, not a hard-coded N01-U01', async () => {
  const { pickUseCaseId } = await import('../lifecyclePlan.mjs');
  assert.equal(pickUseCaseId([{ id: 'AI03-UC01' }, { id: 'AI01-UC02' }], ''), 'AI03-UC01');
  assert.equal(pickUseCaseId([{ id: 'AI03-UC01' }], 'N09-U09'), 'N09-U09');
  assert.equal(pickUseCaseId([], ''), '');
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8'), /pickUseCaseId\(/);
});
test('REQ-080 must fail before: L03 picks the session whose scope names the walked tables, not the newest one of a shared schema', async () => {
  const { sessionInScope } = await import('../lifecyclePlan.mjs');
  assert.equal(sessionInScope({ tables_str: 'cat.other_fx.orders' }, ['cat.fx.accounts']), false);
  assert.equal(sessionInScope({ tables_str: 'cat.fx.accounts,cat.fx.b' }, ['cat.fx.accounts']), true);
  assert.equal(sessionInScope({}, []), false);
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8'), /sessionInScope\(/);
});
