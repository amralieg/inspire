// REQ-653 static guard on the real source (no browser, no server). Each guard is a function of the source text; the
// must-keep case runs it on the real file, the must-fail case runs it on a planted mutation and requires it to reject.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const question = read('components/valueWizard/StepQuestion.jsx');
const WIZARD_FILES = ['StepQuestion.jsx', 'Steps.jsx', 'StepSave.jsx', 'StepFactors.jsx', 'Ask.jsx'];

// REQ-653: question 16px (text-base), body at least 14px (text-sm), nothing smaller in any wizard step.
const tooSmall = (s) => /text-(xs|caption|\[(?:[0-9]|1[0-3])px\])\b/.test(s);
const wizardTextOk = (q, files) => /data-step-question=""\s+className="text-base /.test(q) && /data-step-explainer=""\s+className="text-sm /.test(q)
  && /data-step-example=""\s+className="text-sm /.test(q) && !files.some(tooSmall);
test('REQ-653 must-keep: the real wizard text is 16px questions and at least 14px body', () => {
  assert.ok(wizardTextOk(question, WIZARD_FILES.map((f) => read(`components/valueWizard/${f}`))));
});
test('REQ-653 must-fail: a planted text-xs in a step, or a text-xs explainer, is rejected', () => {
  const files = WIZARD_FILES.map((f) => read(`components/valueWizard/${f}`));
  assert.ok(!wizardTextOk(question, [...files, '<p className="text-xs">x</p>']));
  assert.ok(!wizardTextOk(question.replace(/(data-step-explainer=""\s+className=")text-sm/, '$1text-xs'), files));
});

