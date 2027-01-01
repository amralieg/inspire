import test from 'node:test'; import assert from 'node:assert/strict';
import { verdictAppWalk } from '../mvpChecks.mjs';
const ok = (id) => ({ id, status: 200, dataChars: 400, errors: [] });
test('every page loads with data and no error text: PASS naming the page count', () => {
  const v = verdictAppWalk([ok('n01'), ok('n02')]);
  assert.equal(v.state, 'PASS');
  assert.match(v.evidence, /2 of 2 pages/);
});
test('a page with an error status, empty data region or error text fails and is named', () => {
  assert.deepEqual([verdictAppWalk([ok('a'), { ...ok('b'), status: 500 }]).state, verdictAppWalk([ok('a'), { ...ok('b'), status: 500 }]).evidence.includes('"b" HTTP 500')], ['FAIL', true]);
  assert.match(verdictAppWalk([{ ...ok('c'), dataChars: 0 }]).evidence, /"c" has no data/);
  assert.match(verdictAppWalk([{ ...ok('d'), errors: ['Could not load'] }]).evidence, /"d" shows error "Could not load"/);
});
test('an App with no pages fails', () => {
  assert.equal(verdictAppWalk([]).state, 'FAIL');
});
