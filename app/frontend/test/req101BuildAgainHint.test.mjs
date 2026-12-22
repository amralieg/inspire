import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAgainHint } from '../src/lib/implementWizard.js';

test('REQ-101 the Try again hint never names a version that is not a number', () => {
  assert.doesNotMatch(buildAgainHint({}), /NaN/);
  assert.doesNotMatch(buildAgainHint(null), /NaN/);
  assert.match(buildAgainHint({ spec_version: 3 }), /v3 again as v4/);
});
