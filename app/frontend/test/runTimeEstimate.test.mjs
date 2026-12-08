// REQ-AUD-02: runTimeEstimate is monotonic in table count, never shows a number for zero or unknown tables.
import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateRunSeconds, formatEstimate, sumSeconds } from '../src/lib/runTimeEstimate.js';

test('rows of 5, 50, 500 tables are strictly increasing; zero or unknown gives null', () => {
  const [a, b, c] = [5, 50, 500].map((n) => estimateRunSeconds(n, n * 10));
  assert.ok(a < b && b < c);
  for (const n of [0, -1, undefined, NaN, null]) { assert.equal(estimateRunSeconds(n, 100), null); }
  assert.equal(formatEstimate(null), null);
  assert.equal(formatEstimate(0), null);
});

test('more columns never shorten the estimate, and the text is plain', () => {
  assert.ok(estimateRunSeconds(10, 500) > estimateRunSeconds(10, 0));
  assert.match(formatEstimate(estimateRunSeconds(5, 50)), /^about \d+ min$/);
  assert.equal(formatEstimate(5), 'about 1 min');
  assert.equal(formatEstimate(4800), 'about 1 h 20 min');
  assert.equal(sumSeconds([null, 60, 120]), 180);
  assert.equal(sumSeconds([null]), null);
});
