// REQ-009 (pin): the Advanced Build wizard splits what to deliver from where to place it: two separate steps, in that order.
import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_INSIDE, APP_PLACEMENT_IDS, BUILD_ADVANCED, DELIVERY_LABEL, WHERE_LABEL, NO_SCOPE_STEPS, defaultSpecFromUseCase, wizardSteps } from '../src/lib/implementWizard.js';

const base = defaultSpecFromUseCase({}, { warehouseId: 'wh', inspireDatabase: 'cat.sch', sessionId: 1 });
const spec = { ...base, outputs: { ...base.outputs, app: true, app_placement: 'domain', merge: {} } };

test('REQ-009: "What to deliver" and "Where it lives" are two separate steps, deliver first', () => {
  const steps = wizardSteps('mvp', spec, { ...NO_SCOPE_STEPS, build: BUILD_ADVANCED });
  const deliver = steps.findIndex((s) => s.label === 'What to deliver');
  const where = steps.findIndex((s) => s.label === 'Where it lives');
  assert.equal(DELIVERY_LABEL, 'What to deliver');
  assert.equal(WHERE_LABEL, 'Where it lives');
  assert.ok(deliver >= 0 && where > deliver, `deliver ${deliver} before where ${where}`);
  assert.notEqual(steps[deliver].id, steps[where].id);
  assert.ok(!steps[deliver].sections.includes('app_place'), 'placement is not asked on the deliver step');
  assert.ok(steps[where].sections.includes('app_place'), 'placement is asked on the where step');
});

test('REQ-009: whatever the placement chosen, the deliver step never asks where to place it', () => {
  for (const app_placement of [...APP_PLACEMENT_IDS, APP_INSIDE]) {
    const s = { ...spec, outputs: { ...spec.outputs, app_placement } };
    const steps = wizardSteps('mvp', s, { ...NO_SCOPE_STEPS, build: BUILD_ADVANCED });
    const deliver = steps.find((x) => x.label === 'What to deliver');
    assert.ok(deliver, `a deliver step exists for placement ${app_placement}`);
    assert.ok(!deliver.sections.includes('app_place'), `placement ${app_placement} is not asked on the deliver step`);
  }
});
