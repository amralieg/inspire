// c58 unt3 coverage: REQ-433 (Amr: a use case with a lower score must not show a much higher value at stake than the one ranked above it).
// FINDING: the feature is not built (ledger state BUILDING, D-433). The test is `todo` until src/lib/scoreRefine.js exists.
import test from 'node:test';
import assert from 'node:assert/strict';

test('REQ-433 an inverted pair (score 9 with 1M, score 8.5 with 3M) is flagged, and the minimal swap puts the 3M case just above', { todo: 'REQ-433 not built: no module frontend/src/lib/scoreRefine.js (D-433, state BUILDING)' }, async () => {
  const { scoreInversions, applyRefinement } = await import('../src/lib/scoreRefine.js');
  const list = [{ No: 'A', Score: 9, Value: 1_000_000, Currency: 'USD' }, { No: 'B', Score: 8.5, Value: 3_000_000, Currency: 'USD' }];
  const found = scoreInversions(list);
  assert.equal(found.length, 1);
  assert.deepEqual(applyRefinement(list, found[0]).map((u) => u.No), ['B', 'A']);
  const close = [{ No: 'A', Score: 9, Value: 2_000_000, Currency: 'USD' }, { No: 'B', Score: 8.5, Value: 2_500_000, Currency: 'USD' }];
  assert.equal(scoreInversions(close).length, 0, 'under 1.5x is not flagged');
});
