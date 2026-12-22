import test from 'node:test';
import assert from 'node:assert/strict';
import { load, stubFile, stepCopy } from './support/renderStep.mjs';

const props = { plan: { drivers: [] }, answers: { drivers: {} }, onToggle() {} };
const longSentence = 'This step asks you to tick every single way in which this particular use case could possibly make money or save money for the whole business each year.';
const tooLong = (s) => s.sentences.some((x) => x.split(/\s+/).length > 20);

test('REQ-1540 must-keep: the rendered kinds step has no sentence over 20 words', async () => {
  const copy = stepCopy((await load('./src/components/valueWizard/Steps.jsx', 'StepKinds'))(props));
  assert.ok(copy.words > 0);
  assert.equal(tooLong(copy), false);
});

test('REQ-1540 must-fail: a planted stand-in with a 28-word sentence is flagged', async () => {
  const stub = stubFile(`export default function S() { return <div><p data-step-question="">Q?</p><p data-step-explainer="">${longSentence}</p><p data-step-example="">For example: x</p></div>; }`);
  assert.equal(tooLong(stepCopy((await load(stub))(props))), true);
});
