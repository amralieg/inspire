import test from 'node:test';
import assert from 'node:assert/strict';
import { askProblems } from '../walkgenieask.mjs';
const good = [
  ...[1, 2, 3].map((n) => ({ q: `r${n}`, kind: 'related', text: 'Open orders are 167 of 500.', status: 200 })),
  ...[1, 2, 3].map((n) => ({ q: `o${n}`, kind: 'off', text: 'That is outside the scope of this page.', status: 200 })),
];
test('must-keep: 3 answered and 3 refused passes', () => assert.deepEqual(askProblems(good), []));
test('must-fail: the table list gate 403 on a related question is caught', () => {
  const bad = good.map((t, i) => (i === 0 ? { ...t, text: 'This App does not list the tables it reads', status: 403 } : t));
  assert.equal(askProblems(bad).length, 1);
});
test('must-fail: an off-topic question that is answered is caught', () => {
  const bad = good.map((t, i) => (i === 3 ? { ...t, text: 'Sure, the capital is a city.' } : t));
  assert.match(askProblems(bad)[0], /not refused/);
});
test('must-fail: a missing question is a failure, never a silent pass', () => assert.ok(askProblems(good.slice(1)).length >= 1));
