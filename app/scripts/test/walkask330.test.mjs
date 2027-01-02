import test from 'node:test';
import assert from 'node:assert/strict';
import { answerDone, answerProse, checkAnswer, ANSWER_POLLS } from '../live_walk/walkask330.mjs';

test('REQ-330 tab characters inside the answer table are not a tab-separated dump, tabs in the prose still are', () => {
  const table = 'region\ttotal\nNorth\t5';
  const ok = checkAnswer({ text: answerProse(`Here is the answer\n${table}`, [table]), headers: ['region', 'total'], rowCells: [2], tables: 1 });
  assert.deepEqual(ok, []);
  const bad = checkAnswer({ text: answerProse(`a\tb\n${table}`, [table]), headers: ['region', 'total'], rowCells: [2], tables: 1 });
  assert.deepEqual(bad, ['answer holds a tab-separated dump']);
});
test('the answer read waits until the Genie reply stops streaming, for up to 100 polls of 3 s', () => {
  assert.equal(ANSWER_POLLS, 100);
  assert.equal(answerDone({ text: 'Here is', last: 'Here is', tables: 0 }, 0), false);
  assert.equal(answerDone({ text: 'Here is', last: 'Here is', tables: 0 }, 2), false);
  assert.equal(answerDone({ text: 'Here is a text answer', last: 'Here is a text answer', tables: 0 }, 3), true);
  assert.equal(answerDone({ text: 'Rows', last: 'Rows', tables: 1 }, 0), false);
  assert.equal(answerDone({ text: 'Rows', last: 'Rows', tables: 1 }, 1), true);
  assert.equal(answerDone({ text: '', last: '', tables: 0 }, 5), false);
  assert.equal(answerDone({ text: 'x', last: 'Genie could not answer', tables: 0 }, 0), true);
});
