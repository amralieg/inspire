// REQ-600: Let Inspire decide and Let me choose run the same Classify, Links, Domains and Review steps; Standard Discovery is the default and
// advanced instructions are not a happy-path step. Row-named must-keep and planted must-fail on the real step list and default.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMutated } from './mutatedModule.mjs';

function check(wiz, disc) {
  const steps = wiz.stepsOf(wiz.PATH_DISCOVER).map((s) => s.id);
  assert.deepEqual(steps, ['start', 'path', 'data', 'tree', 'links', 'filters', 'domains', 'review']);
  assert.ok(!steps.some((id) => /advanced|goals|settings/i.test(id)), 'advanced instructions are opt-in, not a step');
  assert.equal(disc.DISCOVERY_TYPE_DEFAULT, disc.DISCOVERY_STANDARD);
}

test('REQ-600 must-keep: both data choices share one step list and Standard Discovery is the default', async () => {
  check(await loadMutated('startWizard.js'), await loadMutated('discoveryType.js'));
});

test('REQ-600 must-fail: a step list that drops Classify after a data choice is caught', async () => {
  const disc = await loadMutated('discoveryType.js');
  const wiz = await loadMutated('startWizard.js', 'const rest = [STEP.data, STEP.tree, STEP.links', 'const rest = [STEP.data, STEP.links');
  assert.throws(() => check(wiz, disc), assert.AssertionError);
});

test('REQ-600 must-fail: AI Enhanced as the default is caught', async () => {
  const disc = await loadMutated('discoveryType.js', 'DISCOVERY_TYPE_DEFAULT = DISCOVERY_STANDARD', 'DISCOVERY_TYPE_DEFAULT = DISCOVERY_AI_ENHANCED');
  const wiz = await loadMutated('startWizard.js');
  assert.throws(() => check(wiz, disc), assert.AssertionError);
});
