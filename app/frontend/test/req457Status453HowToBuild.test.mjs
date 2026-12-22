import test from 'node:test';
import assert from 'node:assert/strict';
import { bundleOf } from './mutatedBundle.mjs';

const SRC = "import * as W from './src/lib/implementWizard.js'; export { W };";
const labelsOf = ({ W }, build) => {
  const spec = W.defaultSpecFromUseCase({}, { warehouseId: 'wh', inspireDatabase: 'cat.sch', sessionId: 1 });
  const app = { ...spec, outputs: { ...spec.outputs, app: true, app_placement: 'domain', merge: {} } };
  return W.wizardSteps('mvp', app, { ...W.NO_SCOPE_STEPS, grouping: true, firstRun: true, build }).map((s) => s.label);
};
const noMeasure = (m) => [m.W.BUILD_STANDARD, m.W.BUILD_ADVANCED].every((b) => { const l = labelsOf(m, b); return l[0] === 'How to build' && !l.includes('Measure'); });

test('REQ-457, REQ-453-status: How to build is the first step and Measure is not a step in either choice (must-keep)', async () => {
  const m = await bundleOf(SRC);
  assert.deepEqual(labelsOf(m, m.W.BUILD_STANDARD), ['How to build', 'What', 'Look', 'Build']);
  assert.ok(noMeasure(m));
});

test('REQ-457, REQ-453-status: a copy of the real wizard that brings a Measure step back is caught (must-fail planted)', async () => {
  const m = await bundleOf(SRC, { filter: /implementWizard\.js$/, from: '[HOW_STEP, DELIVERY_STEP,', to: "[HOW_STEP, { id: 'measure', label: 'Measure' }, DELIVERY_STEP,", loader: 'js' });
  assert.equal(noMeasure(m), false);
});
