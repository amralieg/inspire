import test from 'node:test';
import assert from 'node:assert/strict';
import { TABLE_ELECTION_VALID, TABLE_ELECTION_DECIDE, canonicalTableElection } from '../src/lib/tableElection.js';

// REQ-413: the Launch choice reaches the run as one of the three Table Election modes; a typed or saved value is never rewritten to another mode.
test('REQ-413 every valid election choice maps to itself and the old name maps to Decide (must-keep)', () => {
  for (const v of TABLE_ELECTION_VALID) assert.equal(canonicalTableElection(v), v);
  assert.equal(canonicalTableElection(' All Tables '), 'All Tables', 'whitespace around a choice is ignored');
  assert.equal(canonicalTableElection('Let Inspire Decides'), TABLE_ELECTION_DECIDE);
});

test('REQ-413 an empty value reads as Decide, and an unknown value is kept as given so the backend can refuse it by name (must-fail on a silent rewrite)', () => {
  for (const v of [undefined, null, '', '   ']) assert.equal(canonicalTableElection(v), TABLE_ELECTION_DECIDE);
  assert.equal(canonicalTableElection('Business Only'), 'Business Only');
  assert.ok(!TABLE_ELECTION_VALID.includes('Business Only'));
  assert.equal(TABLE_ELECTION_VALID.filter((v) => v === 'Transactional Only').length, 1);
});
