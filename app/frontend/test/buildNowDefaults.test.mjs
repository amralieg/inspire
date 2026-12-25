import test from 'node:test';
import assert from 'node:assert/strict';
import * as wizard from '../src/lib/implementWizard.js';

test('the early Build line exists and names the steps it keeps as defaults (REQ-344)', () => {
  assert.equal(typeof wizard.buildNowDefaultsText, 'function');
  const f = wizard.buildNowDefaultsText;
  assert.equal(f(['Measure']), 'Uses the defaults for Measure');
  assert.equal(f(['First run', 'Measure']), 'Uses the defaults for First run and Measure');
  assert.equal(f(['', null, 'Measure']), 'Uses the defaults for Measure');
  assert.equal(f([]), '');
  assert.equal(f(undefined), '');
});
