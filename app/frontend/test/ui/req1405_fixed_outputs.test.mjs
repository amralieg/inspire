import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missingFixedOutputs } from '../../src/lib/implementWizard.js';

test('REQ-1405: an MVP that delivered a Genie Agent and a Notebook but no App is flagged', () => {
  assert.deepEqual(missingFixedOutputs({ genie_space: true, notebook: true }), ['app']);
  assert.deepEqual(missingFixedOutputs({ app: true, genie_space: true }), []);
  assert.deepEqual(missingFixedOutputs(undefined), ['app', 'genie_space']);
});
