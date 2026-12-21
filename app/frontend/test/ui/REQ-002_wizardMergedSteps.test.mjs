// REQ-002: the wizard merges Data and Results into one step and the App pages into one "Where it lives" step; What to deliver is the first
// asked step after How to build (REQ-457). Runs the real wizardSteps(); must-fail: the old split steps are not offered.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wizardSteps } from '../../src/lib/implementWizard.js';

const APP = { outputs: { app: true, app_placement: 'domain', merge: {} } };
const SCOPE = { grouping: true, firstRun: true };

test('REQ-002: Data & results is one step and the App placement, pages, look and storage share Where it lives', () => {
  const steps = wizardSteps('mvp', APP, SCOPE);
  const labels = steps.map((s) => s.label);
  assert.equal(labels.filter((l) => l === 'Data & results').length, 1, 'one merged data and results step');
  assert.deepEqual(steps.find((s) => s.id === 'data').panels, ['data', 'results']);
  assert.equal(labels.indexOf('What to deliver') < labels.indexOf('Data & results'), true, 'What to deliver comes before Data & results');
  const where = steps.find((s) => s.id === 'where');
  for (const p of ['app_place', 'app_pages', 'app_experience', 'app_storage', 'app_look']) assert.ok(where.panels.includes(p), `${p} is on Where it lives`);
});

test('REQ-002: must-fail case, no separate Who uses the App, App look, Data, Results or Run it step', () => {
  const ids = wizardSteps('mvp', APP, SCOPE).map((s) => s.id);
  for (const gone of ['app', 'app_look', 'app_storage', 'results', 'run']) assert.equal(ids.includes(gone), false, `${gone} is not a step of its own`);
});
