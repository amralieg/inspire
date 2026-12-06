// REQ-628b: the Launch page choice is 'Let go/inspire decide'; a saved 'Let Inspire Decides' reads as the same choice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TABLE_ELECTION_VALID, TABLE_ELECTION_DECIDE, canonicalTableElection } from '../src/lib/tableElection.js';

test('REQ-628b the table election list and alias map', () => {
  assert.deepEqual(TABLE_ELECTION_VALID, ['Let go/inspire decide', 'All Tables', 'Transactional Only']);
  assert.equal(canonicalTableElection('Let Inspire Decides'), TABLE_ELECTION_DECIDE);
  assert.equal(canonicalTableElection(''), TABLE_ELECTION_DECIDE);
  assert.equal(canonicalTableElection('All Tables'), 'All Tables');
});
