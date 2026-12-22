import test from 'node:test';
import assert from 'node:assert/strict';
import { runValueIn } from '../src/lib/valueFooter.js';

test('REQ-505 a run shows the value box that has an amount, wherever the totals list it', () => {
  const empty = { session_id: 7, run_value: { totals: [] } };
  const full = { session_id: '7', run_value: { totals: [{ amount: 900, currency: 'USD' }] } };
  assert.deepEqual(runValueIn({ runs: [empty], more_runs: [full] }, 7).totals, full.run_value.totals);
  assert.deepEqual(runValueIn({ runs: [full] }, '7').totals, full.run_value.totals);
  assert.deepEqual(runValueIn({ runs: [empty] }, 7), empty.run_value);
  assert.equal(runValueIn({ runs: [full] }, 8), null);
  assert.equal(runValueIn(null, 7), null);
});
