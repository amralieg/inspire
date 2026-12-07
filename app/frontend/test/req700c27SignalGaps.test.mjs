// REQ-700-c27: the signal-column readout the results page shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { signalColumnGaps } from '../src/lib/v130UseCase.js';

test('signalColumnGaps lists each table with the columns no use case names', () => {
  const results = { signal_column_gaps: { 'c.s.suppliers': ['latitude', 'longitude'], 'c.s.customers': ['email_address'], 'c.s.empty': [] } };
  assert.deepEqual(signalColumnGaps(results), [
    { table: 'c.s.suppliers', columns: ['latitude', 'longitude'] },
    { table: 'c.s.customers', columns: ['email_address'] },
  ]);
});

test('signalColumnGaps is empty when the run recorded none', () => {
  assert.deepEqual(signalColumnGaps({}), []);
  assert.deepEqual(signalColumnGaps(null), []);
});
