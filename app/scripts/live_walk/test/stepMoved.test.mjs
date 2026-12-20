// REQ-002: Next on the Data & results step opens its results fold under the same step label; the walk must count that as moving on (it read it as stuck, run 410253219271346).
import test from 'node:test';
import assert from 'node:assert/strict';
import { stepMoved } from '../walklib.mjs';

test('a fold change under the same step label is a move', () => {
  assert.equal(stepMoved({ label: '3. Data & results', text: 'Source tables' }, { label: '3. Data & results', text: 'Where should the result table live?' }), true);
});
test('a new step label is a move', () => {
  assert.equal(stepMoved({ label: '2. What', text: 'a' }, { label: '3. Data & results', text: 'a' }), true);
});
test('same label and same text is not a move', () => {
  assert.equal(stepMoved({ label: '3. Data & results', text: 'x' }, { label: '3. Data & results', text: 'x' }), false);
});
