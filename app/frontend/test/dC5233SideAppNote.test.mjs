// D-C52-33 / REQ-046: a v2 published as a side App while v1 stays live names the side App and says v1 stays live.
import test from 'node:test';
import assert from 'node:assert/strict';
import { implementState } from '../src/lib/implementWizard.js';

const row = (extra = {}) => ({
  status: 'ready_with_warnings', spec_version: 2, live_version: 1, app_name: 'churn-desk-v2',
  asset_status: { checklist: [{ requirement: 'Add a map', status: 'not_met', part: 'app', evidence: 'no map' }] }, ...extra,
});

test('D-C52-33: a side App published with unmet asks names the side App and says v1 stays live', () => {
  const { note } = implementState(row(), null);
  assert.match(note, /^v2 is published .*with 1 unmet ask/);
  assert.match(note, /churn-desk-v2/);
  assert.match(note, /v1 stays live/);
});
