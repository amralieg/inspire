import test from 'node:test';
import assert from 'node:assert/strict';
import { cappedMoneyText } from '../src/lib/valueLabels.js';

const fmt = (unit, amount) => `$${Math.round(amount / 1e6)}M`;

test('REQ-480: a total above 20M reads 20+M', () => {
  assert.equal(cappedMoneyText(fmt, 'USD', 97.1e6), '$20+M');
});

test('REQ-480 must-keep: a total at or under 20M is shown as is', () => {
  assert.equal(cappedMoneyText(fmt, 'USD', 20e6), '$20M');
  assert.equal(cappedMoneyText(fmt, 'USD', 5e6), '$5M');
});
