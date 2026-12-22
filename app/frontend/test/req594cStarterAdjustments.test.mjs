import test from 'node:test';
import assert from 'node:assert/strict';
import { addStarterAdjustment, ADJUSTMENT_STARTERS } from '../src/lib/valueAdjustments.js';

test('economic impact, brand perception and an external factor each start a named adjustment once', () => {
  let rows = [];
  for (const s of ADJUSTMENT_STARTERS) rows = addStarterAdjustment(rows, s.key);
  assert.deepEqual(rows.map((r) => r.name), ADJUSTMENT_STARTERS.map((s) => s.name));
  assert.equal(addStarterAdjustment(rows, 'brand').length, 3);
  assert.equal(rows[2].how, 'pct');
  assert.equal(addStarterAdjustment(rows, 'nope'), rows);
});
