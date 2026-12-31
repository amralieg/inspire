// REQ-652: every value wizard step asks one plain business question with an explainer and an example answer. Row-named proof: every step file's StepQuestion call is checked, with a planted must-fail source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/components/valueWizard/${f}`, import.meta.url), 'utf8');
const stepFiles = ['Steps.jsx', 'StepSave.jsx'];
const calls = (s) => [...s.matchAll(/<StepQuestion\b([^>]*)\/>/g)].map((m) => m[1]);
const problems = (files, component) => [
  ...['data-step-question', 'data-step-explainer', 'data-step-example'].filter((a) => !component.includes(a)).map((a) => `component lacks ${a}`),
  !/For example: /.test(component) && 'example not introduced',
  ...Object.entries(files).flatMap(([name, s]) => [
    calls(s).length === 0 && `${name}: no question`,
    ...calls(s).flatMap((c) => ['question', 'explainer', 'example'].filter((k) => !new RegExp(`\\b${k}=`).test(c)).map((k) => `${name}: ${k} missing`)),
  ]),
].filter(Boolean);
const real = Object.fromEntries(stepFiles.map((f) => [f, read(f)]));

test('REQ-652 must-keep: every real step file asks a question with an explainer and an example, through the one component', () => {
  assert.deepEqual(problems(real, read('StepQuestion.jsx')), []);
  assert.equal(calls(real['Steps.jsx']).length, 2, 'the factor and the money-way steps');
});
test('REQ-652 must-fail: a step with no question, a question without an example, or a component that drops the example is caught', () => {
  assert.deepEqual(problems({ ...real, 'StepSave.jsx': real['StepSave.jsx'].replace(/<StepQuestion[^>]*\/>/, '<p>datetime</p>') }, read('StepQuestion.jsx')), ['StepSave.jsx: no question']);
  assert.deepEqual(problems({ ...real, 'StepSave.jsx': real['StepSave.jsx'].replace(/ example="[^"]*"/, '') }, read('StepQuestion.jsx')), ['StepSave.jsx: example missing']);
  assert.deepEqual(problems(real, read('StepQuestion.jsx').replace('data-step-example=""', '')), ['component lacks data-step-example']);
});
