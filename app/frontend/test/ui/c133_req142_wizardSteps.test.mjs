// REQ-142 (Amr, 13 Nov): the Build wizard is one step after the other in folding sections, 10 steps or fewer, who-uses-the-app and page storage in one step,
// no "Run it" step, and the schedule is part of the first run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wizardSteps, WIZARD_STEPS_MAX, RUN_IT_TITLE } from '../../src/lib/implementWizard.js';

const specs = [null, { outputs: { app: true, genie_space: true } }, { outputs: { app: true, dashboard: true, alert: true } }, { outputs: { dashboard: true } }];
const scopes = [undefined, { grouping: true, firstRun: true }, { grouping: true, firstRun: true, build: 'advanced' }, { grouping: false, firstRun: false, build: 'standard' }];

test('REQ-142: every mode, spec and scope has at most 10 steps, each id once', () => {
  for (const spec of specs) for (const scope of scopes) for (const mode of ['mvp', 'notebook']) {
    const ids = wizardSteps(mode, spec, scope).map((s) => s.id);
    assert.ok(ids.length <= WIZARD_STEPS_MAX && WIZARD_STEPS_MAX <= 10, `${mode} ${JSON.stringify(spec)} ${JSON.stringify(scope)}: ${ids.join(',')}`);
    assert.equal(new Set(ids).size, ids.length);
  }
});

test('REQ-142: no Run it step; the schedule sits in the first-run step; who uses the app and page storage share one step', () => {
  const steps = wizardSteps('mvp', specs[1], { grouping: true, firstRun: true, build: 'advanced', policied: true });
  assert.ok(!steps.some((s) => /run it/i.test(s.label) || s.id === 'run' || s.id === 'run_it'), RUN_IT_TITLE);
  const first = steps.find((s) => s.id === 'first_run');
  assert.ok(first && first.panels.includes('schedule'), 'the schedule is added to the first run');
  const one = steps.filter((s) => s.panels.includes('app_access') && s.panels.includes('app_storage'));
  assert.equal(one.length, 1, 'app_access and app_storage are one step');
  assert.equal(steps.filter((s) => s.panels.includes('app_access') || s.panels.includes('app_storage')).length, 1);
});
