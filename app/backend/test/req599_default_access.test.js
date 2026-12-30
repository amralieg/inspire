const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const libUrl = pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', 'implementWizard.js')).href;

test('REQ-599: a new MVP App opens as each viewer, and the service principal stays an opt-in choice', async () => {
  const w = await import(libUrl);
  assert.equal(w.APP_ACCESS_DEFAULT, 'user');
  const fresh = w.defaultSpecFromUseCase({ id: 'N01-U01', Name: 'Predict churn' }, { warehouseId: 'wh1', inspireDatabase: 'main.inspire' });
  assert.equal(fresh.outputs.app_access, 'user');
  assert.ok(w.APP_ACCESS_CHOICES.some((c) => c.id === 'sp'), 'sp remains selectable');
});
