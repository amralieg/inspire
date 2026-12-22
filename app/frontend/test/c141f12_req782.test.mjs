import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../src/components/${p}`, import.meta.url), 'utf8');

test('REQ-782: the step is called customer factors and names both choices, additive or multiplier', () => {
  const step = read('value/StepAdjustments.jsx');
  assert.match(step, /<h3[^>]*>Your customer factors<\/h3>/);
  assert.match(step, /Additive: adds a whole amount per year/);
  assert.match(step, /Multiplier: changes by a percent/);
  assert.match(read('CalculateValueDialog.jsx'), /question="Which customer factors did we not consider\?"/);
});
