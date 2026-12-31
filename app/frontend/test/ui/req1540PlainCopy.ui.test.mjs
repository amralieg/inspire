// REQ-1540, REQ-1541, REQ-1554 (option A, D-C123-1): the wizard asks in plain business words, one short sentence at a time.
// Reads the step sources: the copy is static text, and the calculations in these files are untouched by this change.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = (f) => readFileSync(new URL(`../../src/components/${f}`, import.meta.url), 'utf8');
const COPY = [
  ['valueWizard/Steps.jsx', 'How does this make or save money?', 'In what ways will this use case make or save money?'],
  ['valueWizard/StepFactors.jsx', 'Trends can lift or lower extra sales. Tick the ones you believe. Costs stay the same.', 'Outside signals can lift or lower the revenue'],
  ['value/StepAdjustments.jsx', 'Add a plan, a contract or a risk. Name it, then pick an amount or a percent. You can skip this step.', 'It goes into the formula above like every other box'],
  ['CalculateValueDialog.jsx', 'Is there anything else we should know?', 'Is there anything we did not consider?'],
  ['valueWizard/StepSave.jsx', 'Accept this as a first estimate?', 'Do you accept these figures as a first estimate?'],
  ['value/StepEconomics.jsx', 'Share of the value you win each year.', 'How much of the value you capture in each of the first 3 years.'],
  ['value/StepMacro.jsx', 'Compare with the wider economy?', 'Use public economic data for these factors?'],
  ['value/StepMacro.jsx', 'Use data your company already shares?', 'See the public data sources'],
  ['value/StepMacro.jsx', 'How much should it move your number?', 'Sensitivity to this series'],
  ['ValueEditPanel.jsx', 'How we got this number', 'How did I calculate it'],
];
for (const [file, now, old] of COPY) {
  test(`REQ-1540 ${file}: plain copy "${now.slice(0, 40)}"`, () => {
    const s = src(file);
    assert.ok(s.includes(now), `${file} must say: ${now}`);
    assert.ok(!s.includes(old), `${file} must not keep: ${old}`);
  });
}
test('REQ-1554 every plain question in the outside data step has a what-this-does line and a Skip', () => {
  const s = src('value/StepMacro.jsx');
  assert.equal((s.match(/data-what-this-does=/g) || []).length, 2);
  assert.ok(s.includes('>Skip</button>'));
  assert.ok(!s.includes('Keep my own estimates'));
});
test('REQ-1540 no sentence in the changed copy runs over 20 words', () => {
  for (const [, now] of COPY) for (const sentence of now.split(/(?<=[.?!])\s+/)) assert.ok(sentence.split(/\s+/).length <= 20, sentence);
});
test('REQ-1554 each plain question in the outside data step carries an App-theme icon', () => {
  const s = src('value/StepMacro.jsx');
  assert.match(s, /from 'lucide-react'/);
  assert.equal((s.match(/data-question-icon=/g) || []).length, 2);
});
