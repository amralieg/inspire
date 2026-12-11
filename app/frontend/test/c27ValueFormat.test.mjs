// RC11K3-K16-01, RC11K3-K05-01: the one money formatter never prints raw digits before a suffix ("$806000000000B").
import test from 'node:test';
import assert from 'node:assert/strict';
import { stakeShort } from '../src/lib/targetKpi.js';
import { valueChips } from '../src/lib/valueLedger.js';

const SHORT = /^-?\$\d{1,3}(\.\d+)?[KMBT]?\+?$/;

test('RC11K3-K16-01: a trillion-plus amount reads as a short figure, never as digits plus B', () => {
  for (const n of [806e18, 1.344873046875e21, 4.873e18, 2.5e12]) {
    const text = stakeShort(n, { kind: 'money', unit: 'USD' });
    assert.match(text, SHORT, `${n} -> ${text}`);
  }
});

test('RC11K3-K05-01: valueChips (moneyText: Review header, all-runs box) gives a short figure for 8.06e20', () => {
  const text = valueChips([{ kind: 'money', unit: 'USD', amount: 806e18 }]).shown[0].text;
  assert.match(text, SHORT, text);
});

test('D-C51-19: a half-way amount rounds up to the same digits in English and Arabic', async () => {
  const { moneyText } = await import('../src/lib/valueWizard.js');
  const digits = (s) => s.match(/\d+(?:\.\d+)?/)[0];
  for (const [n, d] of [[1_150_000, '1.2'], [5_550_000, '5.6'], [2_250_000_000, '2.3']]) {
    assert.equal(digits(moneyText('USD', n, 'English')), d);
    assert.equal(digits(moneyText('USD', n, 'Arabic')), d);
  }
});

// C47-CUJ-B-BUG-22: the formula line keeps full precision, so a $50-to-$104 cost of an hour still moves it ($751,680 reads $751.7K, not the 3-digit $752K).
test('BUG-22: moneyText exact keeps one more digit than the 3-digit amount box', async () => {
  const { moneyText } = await import('../src/lib/valueWizard.js');
  assert.match(moneyText('USD', 751680, 'English', true), /751\.7K/);
  assert.match(moneyText('USD', 751680, 'English'), /752K/);
});
