import test from 'node:test';
import assert from 'node:assert/strict';
import { strategyDocEnabled } from '../../src/lib/strategyDocEnabled.js';

const base = { showcase: false, mayEdit: true, sessionId: 7 };

test('REQ-121: a failed value read (null) still lets the strategy PDF build', () => {
  assert.equal(strategyDocEnabled({ ...base, valueTotals: null }), true);
  assert.equal(strategyDocEnabled({ ...base, valueTotals: { use_cases: {} } }), true);
});

test('REQ-121: must-keep, waits while the read is in flight and never in showcase, read-only or without a run', () => {
  assert.equal(strategyDocEnabled({ ...base, valueTotals: undefined }), false);
  assert.equal(strategyDocEnabled({ ...base, showcase: true, valueTotals: null }), false);
  assert.equal(strategyDocEnabled({ ...base, mayEdit: false, valueTotals: null }), false);
  assert.equal(strategyDocEnabled({ ...base, sessionId: '', valueTotals: null }), false);
});
