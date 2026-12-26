// REQ-445: the lifecycle lane covers Genie in the App and a generated value. Calls the plan, its verdicts and the runner.
import test from 'node:test'; import assert from 'node:assert/strict';
import { STEPS, REQUIRED, planProblems, runPlan, genieVerdict, valueVerdict } from '../lifecyclePlan.mjs';

test('REQ-445: the plan has a Genie step and a value step between the app check and the uninstall', () => {
  const i = REQUIRED.indexOf('L06a-genie');
  assert.ok(i > REQUIRED.indexOf('L06-app-works'));
  assert.equal(REQUIRED[i + 1], 'L06b-value');
  assert.equal(REQUIRED[i + 2], 'L07-uninstall');
  assert.deepEqual(planProblems(STEPS), []);
});
test('REQ-445: a plan without the Genie step is caught, and a red Genie step blocks the uninstall', async () => {
  assert.deepEqual(planProblems(STEPS.filter((s) => s.id !== 'L06a-genie')), ['missing step L06a-genie']);
  const handlers = Object.fromEntries(STEPS.map((s) => [s.id, async () => ({ asserted: s.asserts })]));
  const rows = await runPlan(STEPS, { ...handlers, 'L06a-genie': async () => ({ failures: ['no Genie space'] }) });
  assert.equal(rows.find((r) => r.id === 'L06a-genie').rag, 'FAIL');
  assert.equal(rows.find((r) => r.id === 'L06b-value').rag, 'BLOCKED');
});
test('REQ-445: the verdicts pass a built Genie space and a positive yearly value, and fail without them', () => {
  assert.deepEqual(genieVerdict({ use_cases: { U1: { genie: true } } }, 'U1'), []);
  assert.equal(genieVerdict({ use_cases: { U1: { genie: false } } }, 'U1').length, 1);
  assert.equal(genieVerdict({}, 'U1').length, 1);
  assert.deepEqual(valueVerdict({ yearly: { total: { amount: 250000 } } }), []);
  assert.equal(valueVerdict({ yearly: { total: { amount: 0 } } }).length, 1);
  assert.equal(valueVerdict({}).length, 1);
});
