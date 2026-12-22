// REQ-009: What to deliver (step) and Where it lives (step) are separate, deliver first; placement is asked only on the second.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILD_ADVANCED, NO_SCOPE_STEPS, defaultSpecFromUseCase, wizardSteps } from '../../src/lib/implementWizard.js';

const base = defaultSpecFromUseCase({}, { warehouseId: 'wh', inspireDatabase: 'cat.sch', sessionId: 1 });
const spec = { ...base, outputs: { ...base.outputs, app: true, app_placement: 'domain', merge: {} } };

test('REQ-009: two separate steps, deliver before where, placement only on Where it lives', () => {
  const steps = wizardSteps('mvp', spec, { ...NO_SCOPE_STEPS, build: BUILD_ADVANCED });
  const d = steps.findIndex((s) => s.label === 'What to deliver');
  const w = steps.findIndex((s) => s.label === 'Where it lives');
  assert.ok(d >= 0 && w > d);
  assert.notEqual(steps[d].id, steps[w].id);
  assert.equal(steps[d].sections.includes('app_place'), false);
  assert.equal(steps[w].sections.includes('app_place'), true);
});

test('REQ-009: must-fail case, a joined App still shows Where it lives apart from What to deliver', () => {
  const steps = wizardSteps('mvp', { outputs: { app: true, merge: { app: 'x' } } }, { grouping: false, firstRun: true });
  assert.notEqual(steps.find((s) => s.label === 'What to deliver')?.id, steps.find((s) => s.label === 'Where it lives')?.id);
});

test('REQ-009: Standard build keeps What before Look, placement only on Look', async () => {
  const { BUILD_STANDARD } = await import('../../src/lib/implementWizard.js');
  const steps = wizardSteps('mvp', spec, { ...NO_SCOPE_STEPS, build: BUILD_STANDARD });
  const d = steps.findIndex((s) => s.sections.includes('use_it'));
  const w = steps.findIndex((s) => s.sections.includes('app_place'));
  assert.ok(d >= 0 && w > d);
  assert.equal(steps.filter((s) => s.sections.includes('app_place')).length, 1);
});
