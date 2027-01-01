import test from 'node:test';
import assert from 'node:assert/strict';
import { answerProse, checkAnswer } from '../live_walk/walkask330.mjs';

test('REQ-330 tab characters inside the answer table are not a tab-separated dump, tabs in the prose still are', () => {
  const table = 'region\ttotal\nNorth\t5';
  const ok = checkAnswer({ text: answerProse(`Here is the answer\n${table}`, [table]), headers: ['region', 'total'], rowCells: [2], tables: 1 });
  assert.deepEqual(ok, []);
  const bad = checkAnswer({ text: answerProse(`a\tb\n${table}`, [table]), headers: ['region', 'total'], rowCells: [2], tables: 1 });
  assert.deepEqual(bad, ['answer holds a tab-separated dump']);
});
