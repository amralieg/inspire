import test from 'node:test';
import assert from 'node:assert/strict';
import { unitOf } from '../src/lib/runCurrency.js';

test('REQ-789: a value with no currency of its own takes the run currency, never USD', () => {
  assert.equal(unitOf('', 'EUR'), 'EUR');
  assert.equal(unitOf(undefined, 'GBP'), 'GBP');
});

test('REQ-789: a value that names its own currency keeps it, and USD is only the last fallback', () => {
  assert.equal(unitOf('JPY', 'EUR'), 'JPY');
  assert.equal(unitOf('', ''), 'USD');
});
