// REQ-594i (decision 2A): the "20M+" display cap is gone; every money surface shows the real sum.
import test from 'node:test';
import assert from 'node:assert/strict';

const ledger = await import('../src/lib/valueLedger.js');
const { moneyText } = await import('../src/lib/buildNext.js');
const core = await import('../src/lib/docgen/designs/core.js');

test('T-594-i-01: a 45M money chip reads $45M, never $20M+', () => {
  const { shown } = ledger.valueChips([{ kind: 'money', unit: 'USD', amount: 45e6 }]);
  assert.equal(shown[0].text, '$45M');
  const big = ledger.valueChips([{ kind: 'money', unit: 'USD', amount: 1.25e9 }]).shown[0].text;
  assert.doesNotMatch(big, /\+$/, 'no plus sign on a large sum');
  assert.match(big, /1\.3B|1\.25B/);
});

test('T-594-i-02: the display cap constant is removed (no second place can bring it back)', () => {
  assert.equal(ledger.VALUE_DISPLAY_CAP, undefined);
});

test('T-594-i-03: the next-build line and the docs show the real amount', () => {
  assert.equal(moneyText({ currency: 'USD', amount: 45e6 }), 'USD 45M');
  assert.equal(core.money(45e6, 'USD'), '$45M');
  assert.equal(core.money(3.2e8, 'USD'), '$320M');
});

test('T-594-i-04: a portfolio of entries summing to 35M reads $35M (one summed chip, no cap)', () => {
  const entries = [12e6, 11e6, 12e6].map((amount) => ({ kind: 'money', unit: 'USD', amount }));
  const { shown } = ledger.valueChips(entries);
  assert.equal(shown.length, 1);
  assert.equal(shown[0].text, '$35M');
});
