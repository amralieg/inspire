// REQ-650..653 static guards (no browser): ramp layout fills the width, Edit is a labelled button, every step asks a question, text is not tiny.
// The browser proof lives in ui/c26Sw3bValueScreens.ui.test.mjs; this file runs locally with node alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = (f) => readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8');
const charts = src('valueWizard/ValueCharts.jsx');
const box = src('ValueBox.jsx');
const question = src('valueWizard/StepQuestion.jsx');

test('REQ-650 must-keep: the chart cards sit in a stretching grid, each column takes a share of the width', () => {
  assert.match(charts, /grid items-stretch/);
  assert.match(charts, /minmax\(0, 1fr\)/);
  assert.match(charts, /className="h-8 w-full"/); // the ramp line spans its card
});
test('REQ-650 must-fail: no fixed-width chart card that would leave a void on the right', () => {
  assert.doesNotMatch(charts, /<section[^>]*className=\{?[`"'][^`"']*\bw-\[\d+px\]/);
});
test('REQ-651 must-keep: the value box Edit control is a labelled button with an icon', () => {
  assert.match(box, /data-value-edit=""[^>]*aria-label="Edit value"/);
  assert.match(box, /<Pencil[^>]*\/>\s*Edit\s*<\/button>/);
});
test('REQ-651 must-fail: the Edit button is not styled with a faint text colour', () => {
  const line = box.split('\n').find((l) => l.includes('data-value-edit=""'));
  assert.doesNotMatch(line, /text-text-(secondary|disabled|muted)/);
});
test('REQ-652 must-keep: a step opens with a question, an explainer and an example', () => {
  for (const a of ['data-step-question', 'data-step-explainer', 'data-step-example']) assert.ok(question.includes(a), a);
  assert.match(question, /For example: /);
});
test('REQ-653 must-keep: question 16px (text-base), body at least 14px (text-sm)', () => {
  assert.match(question, /data-step-question=""\s+className="text-base /);
  assert.match(question, /data-step-explainer=""\s+className="text-sm /);
  assert.match(question, /data-step-example=""\s+className="text-sm /);
});
test('REQ-653 must-fail: no wizard step file uses text below 14px', () => {
  for (const f of ['StepQuestion.jsx', 'Steps.jsx', 'StepSave.jsx', 'StepFactors.jsx', 'Ask.jsx']) {
    assert.doesNotMatch(src(`valueWizard/${f}`), /text-(xs|caption|\[(?:[0-9]|1[0-3])px\])\b/, f);
  }
});
