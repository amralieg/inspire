import test from 'node:test';
import assert from 'node:assert/strict';
import { withFixedApp } from '../../src/lib/implementWizard.js';

test('REQ-1405: a spec with no outputs still builds the App with its Genie Agent', () => {
  const sent = withFixedApp({ use_case_id: 'N01-U01' });
  assert.equal(sent.outputs.app, true);
  assert.equal(sent.outputs.genie_space, true);
});

test('REQ-1405: a blocked App and a missing spec are left alone', () => {
  const spec = { use_case_id: 'N01-U01' };
  assert.equal(withFixedApp(spec, { app: true }), spec);
  assert.equal(withFixedApp(null), null);
});

test('REQ-1405: the App and its Genie Agent are the only outputs added, no Dashboard default', () => {
  assert.deepEqual(withFixedApp({ use_case_id: 'N01-U01' }).outputs, { app: true, genie_space: true });
  assert.deepEqual(withFixedApp({ outputs: { alert: true } }).outputs, { alert: true, app: true, genie_space: true });
  assert.equal(withFixedApp({ outputs: { dashboard: true } }).outputs.dashboard, true);
});
