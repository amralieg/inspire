// REQ-599 (T-599-01): a built App signs each viewer in as themselves by default (user identity); the service principal is an opt-in choice.
// Runs the real wizard code: the new-spec default, a saved spec with no valid choice, and the new in-App placement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_INSIDE, APP_ACCESS_CHOICES, APP_ACCESS_DEFAULT, defaultSpecFromUseCase, specFromLatest, withNewApp } from '../../src/lib/implementWizard.js';

test('REQ-599: the access default is the viewer identity and the service principal stays a choice', () => {
  assert.equal(APP_ACCESS_DEFAULT, 'user');
  assert.equal(APP_ACCESS_CHOICES[0].id, 'user');
  assert.ok(APP_ACCESS_CHOICES.some((c) => c.id === 'sp'), 'sp remains an opt-in choice');
});

test('REQ-599: a new build spec carries app_access user, and a saved spec with no valid choice falls back to user', () => {
  const spec = defaultSpecFromUseCase({ id: 'UC-1', name: 'Predict churn' }, {});
  assert.equal(spec.outputs.app_access, 'user');
  const restored = specFromLatest({ spec_json: { outputs: { app_access: 'bogus' } } }, spec, {});
  assert.equal(restored.outputs.app_access, 'user');
  const optIn = specFromLatest({ spec_json: { outputs: { app_access: 'sp' } } }, spec, {});
  assert.equal(optIn.outputs.app_access, 'sp', 'an explicit service-principal choice is kept');
});

test('REQ-599: a new App placed inside another keeps the user identity', () => {
  const spec = defaultSpecFromUseCase({ id: 'UC-1', name: 'Predict churn' }, {});
  const next = withNewApp(spec, APP_INSIDE, {}, {});
  assert.equal(next.outputs.app_access, 'user');
});
