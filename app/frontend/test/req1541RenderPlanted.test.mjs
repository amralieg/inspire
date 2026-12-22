import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { load, stubFile, stepCopy } from './support/renderStep.mjs';

const require = createRequire(import.meta.url);
const calc = require('../../backend/lib/valueDriversCalc.js');
const { projectionOf } = require('../../backend/lib/valueProjection.js');

const props = { plan: { drivers: [] }, answers: { drivers: {} }, onToggle() {} };
const BEFORE_KINDS_WORDS = 42;
const long = 'Tick each way this use case can make or save money for the business, and for each one we will ask a few short questions about how much it changes a year.';

test('REQ-1541 must-keep: the rendered kinds step shows at most half its earlier words, and the same inputs give the same value', async () => {
  const copy = stepCopy((await load('./src/components/valueWizard/Steps.jsx', 'StepKinds'))(props));
  assert.ok(copy.words * 2 <= BEFORE_KINDS_WORDS, `${copy.words} words`);
  assert.equal(calc.amountOf('time_saved', { events_per_year: 8000, people: 2, hours_saved: 0.5, cost_per_hour: 40 }), 320000);
  const p = projectionOf({ gross: { likely: 207889 }, ramp_pct: [40, 70, 100], build_cost: 120000, run_cost_per_year: 20000 });
  assert.deepEqual([p.gross_3y, p.net_3y, p.payback_months], [436567, 256567, 18]);
});

test('REQ-1541 must-fail: a planted stand-in with the old long copy is over the half-words budget', async () => {
  const stub = stubFile(`export default function S() { return <div><p data-step-question="">How does this make or save money?</p><p data-step-explainer="">${long}</p><p data-step-example="">For example: it cuts costs, so tick it.</p></div>; }`);
  assert.ok(stepCopy((await load(stub))(props)).words * 2 > BEFORE_KINDS_WORDS);
});
