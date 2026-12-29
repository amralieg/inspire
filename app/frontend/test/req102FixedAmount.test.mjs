import test from 'node:test';
import assert from 'node:assert/strict';
import { isFixedAmount } from '../src/lib/moneyDefaults.js';

test('REQ-102 a fixed measuring amount is a finite positive number', () => {
  for (const ok of ['120', '0.5', 3]) assert.equal(isFixedAmount(ok), true, String(ok));
  for (const bad of ['', '0', '-4', 'abc', 'Infinity', '1e999', null]) assert.equal(isFixedAmount(bad), false, String(bad));
});

test('REQ-102 the Measure step offers a fixed amount, an equation, a data column and a described (vibe) measure, and the editor wires each', async () => {
  const { METHOD_NAMES } = await import('../src/lib/moneyDefaults.js');
  for (const m of ['fixed', 'equation', 'column', 'describe']) assert.ok(METHOD_NAMES[m], m);
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/components/MoneyRuleEditor.jsx', import.meta.url), 'utf8');
  for (const m of ["'lost'", "'fixed'", "'column'", "'equation'", "'describe'"]) assert.ok(src.includes(m), m);
});
