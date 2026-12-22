import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMutated } from './ui/mutatedModule.mjs';

const LABELS = ['Data groups', 'First run', 'Measure'];

function check(m) {
  assert.equal(m.buildNowDefaultsText(LABELS), 'Uses the defaults for Data groups, First run and Measure');
  assert.equal(m.buildNowDefaultsText([]), '', 'no skipped step, no line');
}

test('REQ-344 must-keep: the early Build button line names the steps it keeps as defaults', async () => {
  check(await loadMutated('implementWizard.js'));
});

test('REQ-344 must-fail: a copy whose line no longer names the steps is caught', async () => {
  const m = await loadMutated('implementWizard.js', 'Uses the defaults for ${joinWords(names)}', 'Uses the defaults');
  assert.throws(() => check(m), assert.AssertionError);
});
