import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VALUE_STEPS } from '../../src/lib/valueSteps.js';

const read = (f) => readFileSync(new URL(`../../src/components/${f}`, import.meta.url), 'utf8');

test('REQ-1540 the wizard step rail is option A and matches the shared step list', () => {
  const m = read('CalculateValueDialog.jsx').match(/const STEPS = (\[[^\]]*\]);/);
  assert.ok(m, 'the dialog declares its seven steps');
  assert.deepEqual(eval(m[1]), VALUE_STEPS);
  assert.equal(VALUE_STEPS.length, 7);
});

test('REQ-1540 the value page and wizard copy has no banned technical term', () => {
  for (const f of ['CalculateValueDialog.jsx', 'ValueBigNumber.jsx', 'valueWizard/StepSave.jsx', 'valueWizard/Steps.jsx']) {
    const text = [...read(f).matchAll(/(?:question|explainer|example|label|title)="([^"]*)"|>([A-Za-z][^<>{}]{3,})</g)].map((x) => x[1] || x[2]).join(' ');
    assert.ok(!/\b(NPV|CAGR|IRR|EBITDA|WACC)\b/.test(text), f);
  }
});
