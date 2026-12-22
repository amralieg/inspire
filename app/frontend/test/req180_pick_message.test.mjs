import test from 'node:test';
import assert from 'node:assert/strict';
import { pickMessageShape } from '../src/lib/pickProblem.js';

test('a metric view pick is a neutral note with no Try again', () => {
  const text = 'main.s.revenue is a metric view, so go/inspire leaves it out of Data Management; pick its source table instead.';
  assert.deepEqual(pickMessageShape(text), { tone: 'note', retry: false });
});

test('a gone table is an error Try again cannot fix; a passing fault keeps Try again', () => {
  const gone = 'main.s.orders has no columns go/inspire can read. It was dropped or renamed, or your access does not include it. Swap it in Edit > Data step for the table you mean.';
  assert.deepEqual(pickMessageShape(gone), { tone: 'error', retry: false });
  assert.deepEqual(pickMessageShape('The columns could not be searched. Try again.'), { tone: 'error', retry: true });
});
