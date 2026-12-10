// REQ-C47-CUJ-B-BUG-10 (B01 row/drawer and Terms show the same saved amount) is covered here.
// C47-CUJ-B-BUG-10 (REQ-544): the wizard's Terms and accept page rounds a saved amount like the use case row and the drawer (three significant digits): $103,200 reads "$103K" everywhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import { moneyText, totalText } from '../../src/lib/valueWizard.js';
import { threeDigits } from '../../src/lib/valueLabels.js';
import { valueChips } from '../../src/lib/valueLedger.js';

const ROW = (unit, amount) => valueChips([{ kind: 'money', unit, amount: threeDigits(Number(amount)) }]).shown[0].text; // what ValueBox shows on the row and in the drawer

test('C47-CUJ-B-BUG-10: the wizard shows a saved amount exactly as the row and the drawer do', () => {
  for (const a of [103200, 405556, 1234567, 12400, 999]) assert.equal(moneyText('USD', a), ROW('USD', a), `amount ${a}`);
  assert.equal(moneyText('USD', 103200), '$103K');
  assert.equal(totalText({ total: { unit: 'USD', amount: 103200 } }), '$103K');
});

test('the formula line can ask for the exact amount while the default stays at three digits (C47-CUJ-B-BUG-22)', () => {
  assert.equal(moneyText('USD', 751680), '$752K');
  assert.equal(moneyText('USD', 751680, undefined, true), '$751.7K');
});
