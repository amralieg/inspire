import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/zeroAlertAcceptance.js';

test('187 zeroAlertAcceptance', () => {
  const { acceptanceFor } = m;
  assert.deepEqual(acceptanceFor({ alerts: 0, stability: 0 }), { applicable: false, publish: true, line: 'No alerts were flagged in this run' });
  assert.equal(acceptanceFor({ alerts: 5, stability: 0.4 }).publish, false);
  assert.equal(acceptanceFor({ alerts: 5, stability: 0.7 }).publish, true);
});
