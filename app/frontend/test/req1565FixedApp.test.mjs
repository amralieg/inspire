import test from 'node:test';
import assert from 'node:assert/strict';
import { withFixedApp } from '../src/lib/implementWizard.js';

test('REQ-1565: Add the App on a build without one sends app and genie_space on, so the rebuild queues a change', () => {
  const built = { outputs: { app: false, genie_space: false, dashboard: true, alert: true } };
  const sent = withFixedApp(built, {});
  assert.equal(sent.outputs.app, true);
  assert.equal(sent.outputs.genie_space, true);
  assert.deepEqual({ ...sent.outputs, app: false, genie_space: false }, built.outputs);
  assert.equal(withFixedApp(built, { app: { reason: 'refused' } }), built);
});
