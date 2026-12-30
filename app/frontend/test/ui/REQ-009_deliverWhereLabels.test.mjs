import test from 'node:test';
import assert from 'node:assert/strict';
import { wizardSteps } from '../../src/lib/implementWizard.js';

const APP = { outputs: { app: true, app_placement: 'domain', merge: {} } };
const SCOPE = { grouping: true, firstRun: true };

test('REQ-009: What to deliver and Where it lives are two separate wizard steps, deliver first', () => {
  const steps = wizardSteps('mvp', APP, SCOPE);
  const labels = steps.map((s) => s.label);
  const d = labels.indexOf('What to deliver');
  const w = labels.indexOf('Where it lives');
  assert.ok(d >= 0, 'What to deliver is a step');
  assert.ok(w > d, 'Where it lives is a later step');
  assert.notEqual(steps[d].id, steps[w].id);
});

test('REQ-009: must-fail case, no single combined Deliver step', () => {
  const labels = wizardSteps('mvp', APP, SCOPE).map((s) => s.label);
  assert.equal(labels.includes('Deliver'), false);
});
