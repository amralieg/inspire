import test from 'node:test';
import assert from 'node:assert/strict';
import { choicesOf, passes, narrowChoices, choicesHint, CHOICES_SHOWN } from '../src/lib/dataGrid.js';

// REQ-380: a column with values never lists "0" groups. A value that reads as falsy (0, false) is still a group; only an empty cell is not.
test('REQ-380 group choices keep 0 and false and drop only empty cells (must-fail on a truthiness filter)', () => {
  const rows = [{ a: 0 }, { a: false }, { a: 'x' }, { a: 'x' }, { a: null }, { a: undefined }, { a: '  ' }, { a: '' }];
  assert.deepEqual(choicesOf(rows, { key: 'a' }), ['0', 'false', 'x']);
  assert.equal(passes('text', 0, { values: ['0'] }), true);
  assert.equal(passes('text', false, { values: ['false'] }), true);
});

test('REQ-380 a column empty in every row has no choices, and the choice list counts and caps what it shows (must-keep)', () => {
  assert.deepEqual(choicesOf([{ a: null }, { a: '' }], { key: 'a' }), []);
  assert.deepEqual(choicesOf(undefined, { key: 'a' }), []);
  const many = Array.from({ length: CHOICES_SHOWN + 5 }, (_, i) => `v${i}`);
  const n = narrowChoices(many, '');
  assert.equal(n.shown.length, CHOICES_SHOWN);
  assert.equal(n.count, CHOICES_SHOWN + 5);
  assert.match(choicesHint(n.count), /Showing 200 of 205 choices/);
  assert.equal(choicesHint(3), '');
});
