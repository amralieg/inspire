// REQ-599: row-named must-keep and planted must-fail. A copy of the wizard module with the default flipped to the service principal
// must be caught by the same checks that pass on the real module.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMutated } from './mutatedModule.mjs';

function check(m) {
  const spec = m.defaultSpecFromUseCase({ id: 'UC-1', name: 'Predict churn' }, {});
  assert.equal(m.APP_ACCESS_DEFAULT, 'user');
  assert.equal(spec.outputs.app_access, 'user');
  assert.equal(m.specFromLatest({ spec_json: { outputs: { app_access: 'bogus' } } }, spec, {}).outputs.app_access, 'user');
}

test('REQ-599 must-keep: the real module defaults every viewer to their own identity', async () => {
  check(await loadMutated('implementWizard.js'));
});

test('REQ-599 must-fail: a module whose default is the service principal is caught', async () => {
  const mutated = await loadMutated('implementWizard.js', "export const APP_ACCESS_DEFAULT = 'user'", "export const APP_ACCESS_DEFAULT = 'sp'");
  assert.throws(() => check(mutated), assert.AssertionError);
});
