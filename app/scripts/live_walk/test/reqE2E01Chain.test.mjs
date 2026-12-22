import test from 'node:test'; import assert from 'node:assert/strict';
import { STEPS, REQUIRED, planProblems, runPlan, chainVerdict, docsVerdict, dashboardVerdict } from '../lifecyclePlan.mjs';

const pass = async (ctx, ids) => Object.fromEntries(ids.map((id) => [id, async () => ({ asserted: STEPS.find((s) => s.id === id).asserts })]));

test('REQ-E2E-01: the plan carries a docs step and a dashboard and alert step and stays complete', () => {
  assert.ok(REQUIRED.includes('L03a-docs') && REQUIRED.includes('L06c-chain'));
  assert.deepEqual(planProblems(STEPS), []);
});
test('REQ-E2E-01: the chain is green only when every stage passed, and names each stage that did not', async () => {
  const green = await runPlan(STEPS, await pass({}, REQUIRED), {});
  assert.deepEqual(chainVerdict(green), []);
  const red = await runPlan(STEPS, { ...(await pass({}, REQUIRED)), 'L06c-chain': async () => ({ failures: ['no dashboard'] }) }, {});
  assert.deepEqual(chainVerdict(red), ['dashboard and alert']);
  assert.deepEqual(chainVerdict(red.filter((r) => r.id !== 'L03a-docs')), ['docs', 'dashboard and alert']);
});
test('REQ-E2E-01: the docs and dashboard verdicts read the real responses', () => {
  assert.deepEqual(docsVerdict({ ok: true, status: 200 }), []);
  assert.deepEqual(docsVerdict({ ok: false, status: 415 }), ['documents save 415']);
  assert.deepEqual(dashboardVerdict({ use_cases: { u1: { dashboard: true } } }, 'u1'), []);
  assert.deepEqual(dashboardVerdict({ use_cases: { u1: { dashboard: false } } }, 'u1'), ['no dashboard on the built use case u1']);
});
