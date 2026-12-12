// REQ-142: the Build wizard is one flat list of steps (folding sections, no wizard inside a wizard): 10 steps or fewer, no separate
// "run it" step, the schedule ("Keep it fresh") lives in First run, and who uses the App plus page storage are one step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wizardSteps, WIZARD_STEPS_MAX, FIRST_RUN_STEP } from '../src/lib/implementWizard.js';

const scopes = [{ grouping: true, firstRun: true }, { grouping: false, firstRun: false }, { grouping: true, firstRun: true, editing: true }];
const specs = [null, { outputs: { app: true } }, { outputs: { app: true, merge: { app: true } } }];

test('REQ-142 every Build wizard path has 10 steps or fewer, each id once, with no separate run step', () => {
  for (const scope of scopes) for (const spec of specs) {
    const steps = wizardSteps('mvp', spec, scope);
    const ids = steps.map((s) => s.id);
    assert.ok(steps.length <= WIZARD_STEPS_MAX, `${steps.length} steps: ${ids}`);
    assert.equal(new Set(ids).size, ids.length, `a step id repeats: ${ids}`);
    assert.ok(!ids.some((id) => id === 'run' || id === 'run_it'), `no run-it step: ${ids}`);
    assert.equal(ids.at(-1), 'summary', 'the last step is Review & build');
  }
});

test('REQ-142 the schedule sits in First run, the step before Review, never as its own step', () => {
  for (const scope of scopes) {
    const steps = wizardSteps('mvp', { outputs: { app: true } }, scope);
    const ids = steps.map((s) => s.id);
    assert.ok(!ids.includes('schedule') && !ids.includes('fresh'), `schedule is not a step: ${ids}`);
    const first = steps.find((s) => s.id === FIRST_RUN_STEP.id);
    assert.ok(first.panels.includes('schedule') && first.panels.includes('fresh'), `First run holds Keep it fresh and the schedule: ${first.panels}`);
  }
});

test('REQ-142 who uses the App and page storage are panels of ONE Where step', () => {
  const steps = wizardSteps('mvp', { outputs: { app: true } }, { grouping: true, firstRun: true });
  const where = steps.filter((s) => s.id === 'where');
  assert.equal(where.length, 1, 'one Where step');
  assert.ok(where[0].panels.includes('app_storage'), `storage is a panel of the Where step: ${where[0].panels}`);
  assert.ok(steps.filter((s) => s.panels.includes('app_storage')).length === 1, 'storage is in no other step');
});
