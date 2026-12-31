// REQ-770 (Amr): while all values are calculated a box keeps adding up the value; the value Edit button looks like the use-case-name Edit button;
// Edit opens the existing number, how it was calculated, and Keep this number / Let me add manually / Recalculate.
// The AI-grounded formula part is proven by the agent py tests (value plan); the browser proof is on CI and in the owed live walk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runProgress } from '../../src/lib/valueBulk.js';

const src = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8');

test('REQ-770: the running box adds each finished row, per currency, and ignores rows still working or failed', () => {
  const rows = [
    { state: 'done', yearly: { total: { amount: 1500000, unit: 'USD' } } },
    { state: 'done', yearly: { total: { amount: 500000, unit: 'USD' } } },
    { state: 'working' },
    { state: 'failed' },
  ];
  const p = runProgress(rows);
  assert.equal(p.done, 2);
  assert.equal(p.totals.length, 1);
  assert.equal(p.totals[0].amount, 2000000);
  assert.equal(runProgress([]).totals.length, 0, 'must-keep: nothing calculated, nothing added');
});

test('REQ-770: the value box Edit button wears the use-case-name Edit style, and its panel offers the three choices', () => {
  assert.match(src('components/ValueBox.jsx'), /import \{ EDIT_BTN \} from '\.\/UseCaseNameEditor'/);
  assert.match(src('components/ValueBox.jsx'), /className=\{`ms-1 \$\{EDIT_BTN\}`\}/);
  assert.match(src('components/UseCaseNameEditor.jsx'), /export const EDIT_BTN = /);
  assert.match(src('components/UseCaseNameEditor.jsx'), /className=\{`\$\{overlap \? '-ms-14' : 'ms-1'\} \$\{EDIT_BTN\}`\}/); // the name editor wears the same constant
  const panel = src('components/ValueEditPanel.jsx');
  for (const label of ['Keep this number', 'Let me add manually', 'Recalculate']) assert.ok(panel.includes(label), label);
});
