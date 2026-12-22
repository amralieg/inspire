// REQ-142 (Amr, 13 Nov): one step after the other, 10 steps or fewer, who-uses-the-app and page storage in one step, no "Run it" step, schedule in the first run.
// c139g21: each rule is one check run on the real wizardSteps output (must-keep) and on a planted bad step list (must-fail).
import test from 'node:test';
import assert from 'node:assert/strict';
import { wizardSteps, WIZARD_STEPS_MAX } from '../../src/lib/implementWizard.js';

const scope = { grouping: true, firstRun: true, build: 'advanced', policied: true };
const real = () => wizardSteps('mvp', { outputs: { app: true, genie_space: true } }, scope);

function check(steps) {
  const ids = steps.map((s) => s.id);
  assert.ok(ids.length <= Math.min(10, WIZARD_STEPS_MAX), `at most 10 steps: ${ids.length}`);
  assert.ok(!steps.some((s) => /run it/i.test(s.label) || s.id === 'run' || s.id === 'run_it'), 'no Run it step');
  assert.ok(steps.find((s) => s.id === 'first_run')?.panels.includes('schedule'), 'schedule is in the first run');
  assert.equal(steps.filter((s) => s.panels.includes('app_access') && s.panels.includes('app_storage')).length, 1, 'access and storage share one step');
  assert.equal(steps.filter((s) => s.panels.includes('app_access') || s.panels.includes('app_storage')).length, 1, 'neither is also elsewhere');
}

test('REQ-142 must-keep: the real wizard steps pass every folding rule', () => check(real()));

test('REQ-142 must-fail: a Run it step, an 11th step, a schedule outside the first run, or access and storage split are each caught', () => {
  const extra = { id: 'x', label: 'Extra', sections: [], advanced: [], panels: [] };
  const mutants = {
    runIt: [...real(), { id: 'run_it', label: 'Run it', sections: [], advanced: [], panels: [] }],
    eleven: [...real(), ...Array.from({ length: 11 }, (_, i) => ({ ...extra, id: `x${i}` }))],
    scheduleApart: real().map((s) => (s.id === 'first_run' ? { ...s, panels: s.panels.filter((p) => p !== 'schedule') } : s)),
    split: real().flatMap((s) => (s.panels.includes('app_access') && s.panels.includes('app_storage')
      ? [{ ...s, id: 'a', panels: s.panels.filter((p) => p !== 'app_storage') }, { ...s, id: 'b', panels: ['app_storage'] }] : [s])),
  };
  for (const [name, steps] of Object.entries(mutants)) assert.throws(() => check(steps), assert.AssertionError, name);
});
