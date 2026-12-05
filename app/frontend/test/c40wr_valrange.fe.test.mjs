// C40 valrange T-VAL-07 (REQ-448): a card whose shown per-year amount is outside 100K-100M always carries the plain reason, even with no saved check.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shownCheck } from '../src/lib/valueBulk.js';

test('a sub-100K amount with no saved check gets the plain range note', () => {
  const c = shownCheck(undefined, 'USD', 95800);
  assert.equal(c.outside, true);
  assert.match(c.reason, /Check this value: .* is outside the usual 100K-100M range/);
});
test('an amount above 100M and a 0 get the note too', () => {
  assert.ok(shownCheck(null, 'USD', 250e6)?.outside);
  assert.ok(shownCheck({}, 'USD', 0)?.outside);
});
test('an in-range amount has no note; the server check wins when present', () => {
  assert.equal(shownCheck(undefined, 'USD', 500000), null);
  const server = { outside: 'low', reason: 'x' };
  assert.equal(shownCheck(server, 'USD', 500000), server);
});
