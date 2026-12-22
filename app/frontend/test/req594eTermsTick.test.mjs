import test from 'node:test';
import assert from 'node:assert/strict';
import { termsGate } from '../src/lib/valueWizard.js';

test('REQ-594e: ticking the terms approves and enables the save step; unticked it stays off with the hint', () => {
  assert.deepEqual(termsGate({ accepted: false }), { approved: false, saveEnabled: false, hint: 'Tick accept to proceed' });
  assert.deepEqual(termsGate({ accepted: true }), { approved: true, saveEnabled: true, hint: '' });
  assert.equal(termsGate({ accepted: true, busy: true }).saveEnabled, false);
  assert.equal(termsGate({ saved: true }).saveEnabled, false);
});
