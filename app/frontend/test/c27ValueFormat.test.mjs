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
