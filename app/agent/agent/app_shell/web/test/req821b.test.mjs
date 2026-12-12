import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compact, money, underOne } from '../src/format.js';

// REQ-821b (Amr: "Keep 1 decimal on K/M, '<$1'"): compact amounts keep one decimal; a money amount above 0 and under 1 reads '<$1'.
test('REQ-821b: compact K and M amounts keep one decimal, and a whole thousand drops the .0', () => {
  assert.equal(compact(1500), '1.5K');
  assert.equal(compact(2500000), '2.5M');
  assert.equal(compact(2000), '2K');
  assert.equal(compact(-1500), '-1.5K');
  assert.equal(money(1500, 'USD'), '$1.5K');
  assert.equal(money(2500000, 'USD'), '$2.5M');
  assert.equal(money(-2500000, 'USD'), '-$2.5M');
});

test("REQ-821b: a money amount above 0 and under 1 reads '<$1', never $0", () => {
  assert.equal(underOne(0.4, 'USD'), '<$1');
  assert.equal(money(0.4, 'USD'), '<$1');
  assert.equal(money(0.99, 'EUR'), '<€1');
  assert.equal(underOne(0, 'USD'), '');
  assert.equal(underOne(1, 'USD'), '');
  assert.equal(money(1, 'USD'), '$1');
});
