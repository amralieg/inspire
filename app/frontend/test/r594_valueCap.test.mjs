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

// REQ-025: the run level shows the total at stake and what is saved across its MVPs: the sum of the measured highs of the live (built) use cases, per currency.
const { progressOf, buildNextOf } = await import('../src/lib/buildNext.js');
const row = (id, built, high, currency = 'USD') => ({ id, built, started: built, score: 1, starred: false, tables: [], est: high == null ? null : { high, currency } });

test('REQ-025: the run total at stake sums the live MVPs only, and counts live of total', () => {
  const p = progressOf([row('a', true, 100), row('b', true, 50), row('c', false, 900), row('d', true, null)]);
  assert.deepEqual(p, { total: 4, live: 3, atStake: [{ currency: 'USD', amount: 150 }] });
});

test('REQ-025: the run total keeps one amount per currency, largest first, never adds across currencies', () => {
  const p = progressOf([row('a', true, 10, 'EUR'), row('b', true, 70, 'USD'), row('c', true, 5, 'EUR')]);
  assert.deepEqual(p.atStake, [{ currency: 'USD', amount: 70 }, { currency: 'EUR', amount: 15 }]);
});

test('REQ-025: Build next carries the same run total as the progress line', () => {
  const rows = [row('a', true, 40), row('b', false, 300)];
  const plan = buildNextOf(rows);
  assert.deepEqual(plan.atStake, progressOf(rows).atStake);
  assert.equal(plan.live, 1);
});
