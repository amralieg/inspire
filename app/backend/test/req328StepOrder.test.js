const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const libUrl = pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', 'implementWizard.js')).href;

test('REQ-328: the wizard asks features, then Where it lives with the App experience before storage and look, then the summary', async () => {
  const w = await import(libUrl);
  const steps = w.wizardSteps('mvp', { outputs: { app: true } }, { grouping: true, firstRun: true, policied: true });
  assert.deepEqual(steps.map((s) => s.id).slice(-3), ['features', 'where', 'summary']);
  const where = steps.find((s) => s.id === 'where');
  assert.deepEqual(where.sections, ['app_place', 'app_pages', 'app_access', 'app_experience', 'app_storage', 'app_look']);
  const noApp = w.wizardSteps('mvp', { outputs: { app: false } }).map((s) => s.id);
  assert.equal(noApp.includes('where'), false);
  assert.equal(noApp[noApp.length - 1], 'summary');
});
