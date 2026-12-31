import test from 'node:test';
import assert from 'node:assert/strict';

const ledger = await import('../src/lib/valueLedger.js');

const showsRealSum = (valueChips) => {
  const entries = [30e6, 15e6].map((amount) => ({ kind: 'money', unit: 'USD', amount }));
  const { shown } = valueChips(entries);
  assert.equal(shown.length, 1);
  assert.equal(shown[0].text, '$45M', 'the real sum, no 20M+ cap');
};

const cappedStub = (entries) => {
  const total = entries.reduce((s, e) => s + e.amount, 0);
  const capped = Math.min(total, 20e6);
  return ledger.valueChips([{ kind: 'money', unit: 'USD', amount: capped }]).shown.length
    ? { shown: [{ text: total > 20e6 ? '$20M+' : '$' + capped / 1e6 + 'M' }] }
    : { shown: [] };
};

test('REQ-594i (must-fail): a stub that caps the sum at 20M+ is caught', () => {
  assert.throws(() => showsRealSum(cappedStub), assert.AssertionError);
});

test('REQ-594i (must-keep): the real valueChips shows the real sum', () => {
  showsRealSum(ledger.valueChips);
});
