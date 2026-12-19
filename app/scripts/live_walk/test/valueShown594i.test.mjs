// REQ-594i: parse and compare of the shown number; the planted-clamp cases must FAIL the comparison (must-fail proof).
import test from 'node:test'; import assert from 'node:assert/strict';
import { parseMoney, sameShown, allMoney, aboveCap } from '../valueShown.mjs';

test('parse reads units and the precision of the shown figure', () => {
  assert.deepEqual(parseMoney('$24.5M a year'), { amount: 24500000, tol: 50000 });
  assert.equal(parseMoney('$1,234,567').amount, 1234567);
  assert.equal(parseMoney('$1.2B').amount, 1.2e9);
  assert.equal(parseMoney('no money'), null);
  assert.equal(allMoney('A $3M and B $31.5M').length, 2);
});
test('the real sum above 20M matches SQL to the shown precision', () => {
  assert.equal(sameShown('$31.5M', 31498000).ok, true);
  assert.equal(sameShown('$31,498,000', 31498000).ok, true);
  assert.equal(aboveCap(31498000), true);
});
test('MUST FAIL: a page with the 20M clamp re-planted shows $20M for a 31.5M sum, and the assertion fails', () => {
  const clamped = (sql) => `$${Math.min(sql, 20e6) / 1e6}M`;
  const r = sameShown(clamped(31498000), 31498000);
  assert.equal(r.ok, false); assert.match(r.why, /page shows 20000000, SQL says 31498000/);
  assert.equal(sameShown(clamped(95e6), 95e6).ok, false, 'portfolio total clamped');
});
test('a wrong number below the cap also fails', () => assert.equal(sameShown('$4.0M', 5200000).ok, false));

import { readFileSync } from 'node:fs';
test('walk594 reads the saved number from the Edit value panel and waits for the total (wk594ir5: the old "a year" regex read "")', () => {
  const src = readFileSync(new URL('../walk594.mjs', import.meta.url), 'utf8');
  assert.match(src, /\[data-panel-amount\]/);
  assert.doesNotMatch(src, /\(\?=\\s\+a year\)/);
  assert.match(src, /tot\.waitFor\(/);
  assert.equal(sameShown('$24.5M', 24500000).ok, true);
});
test('walk594 reads the Review run total from [data-run-value-total] (wk594ir7: [data-value-total] [data-total-amount] is the cross-run Overview and read "")', () => {
  const src = readFileSync(new URL('../walk594.mjs', import.meta.url), 'utf8');
  assert.match(src, /\[data-run-value-total\]/);
  assert.doesNotMatch(src, /\[data-value-total\] \[data-total-amount\]/);
});
