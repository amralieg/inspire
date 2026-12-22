import test from 'node:test';
import assert from 'node:assert/strict';
import { hasAnswers, startOver, pickedAfter } from '../../src/lib/helpMeChoose.js';

const rows = [{ type: 'Risk', 'Business Domain': 'A' }, { type: 'Opportunity', 'Business Domain': 'B' }];

test('start over clears answers and shows every use case again', () => {
  assert.equal(hasAnswers({ type: ['grow'] }), true);
  assert.equal(hasAnswers({ type: [] }), false);
  const s = startOver(rows);
  assert.deepEqual(s.answers, {});
  assert.equal(s.picked.length, rows.length);
  assert.equal(pickedAfter(rows, { type: ['grow'] }).length <= rows.length, true);
});
