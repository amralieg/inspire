// REQ-121: every finished run gets the strategy PDF by default. Real strategyDocNeeded(): built when none is listed, never twice, never for a failed or empty run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { strategyDocNeeded, strategyFileName } from '../../src/lib/strategyDoc.js';

const session = { session_id: 7, completed_on: '2026-12-01T10:00:00Z', processing_status: 'completed' };
const UC = [{ id: 1 }];
const pdf = { name: 'Acme_strategy.pdf', path: '/r/Acme_strategy.pdf', is_directory: false };
const other = { name: 'Acme_use_cases.xlsx', path: '/r/Acme_use_cases.xlsx', is_directory: false };

test('REQ-121: a finished run with no strategy PDF listed needs one', () => {
  assert.equal(strategyDocNeeded({ session, useCases: UC, rootFiles: [other], tree: {} }), true);
  assert.equal(strategyFileName('Acme Co'), 'Acme_Co_strategy.pdf');
});

test('REQ-121: must-keep, a listed strategy PDF, no use cases, an unread listing or a failed run builds nothing', () => {
  assert.equal(strategyDocNeeded({ session, useCases: UC, rootFiles: [other, pdf], tree: {} }), false);
  assert.equal(strategyDocNeeded({ session, useCases: [], rootFiles: [other], tree: {} }), false);
  assert.equal(strategyDocNeeded({ session, useCases: UC, rootFiles: null, tree: {} }), false);
  assert.equal(strategyDocNeeded({ session: { ...session, processing_status: 'failed' }, useCases: UC, rootFiles: [other], tree: {} }), false);
});
