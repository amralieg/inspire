import test from 'node:test';
import assert from 'node:assert/strict';
import { metricProblem } from '../walkd180aVerdict.mjs';
test('D-180A walk verdict: plain tables listed, metric view absent', () => {
  const t = ['c.s.a', 'c.s.b'];
  assert.deepEqual(metricProblem(['c', 'c.s', 'c.s.a', 'c.s.b'], t, 'c.s.m'), []);
  assert.equal(metricProblem(['c.s.a', 'c.s.b', 'c.s.m'], t, 'c.s.m').length, 1);
  assert.equal(metricProblem(['c.s.a'], t, 'c.s.m').length, 1);
});
