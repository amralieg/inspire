import test from 'node:test';
import assert from 'node:assert/strict';
import { resultTableShortName } from '../../src/lib/implementWizard.js';

test('REQ-194 the Build Summary shows the result table by its own name, not the three-part path', () => {
  assert.equal(resultTableShortName('main.analytics.uc_results'), 'uc_results');
  assert.equal(resultTableShortName(''), '');
});
