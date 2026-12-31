import test from 'node:test';
import assert from 'node:assert/strict';
import { valueTotalSettling } from '../src/lib/valueBulk.js';

test('REQ-1571: the run total is provisional while this session value run goes, on a run with final results too, and steady once it is saved', () => {
  assert.equal(valueTotalSettling({ isProgressive: false, bulkRun: { sessionId: '7', running: true }, sessionId: 7 }), true);
  assert.equal(valueTotalSettling({ isProgressive: false, bulkRun: { sessionId: '7', running: false }, sessionId: 7 }), false);
  assert.equal(valueTotalSettling({ isProgressive: false, bulkRun: { sessionId: '8', running: true }, sessionId: 7 }), false);
  assert.equal(valueTotalSettling({ isProgressive: true, bulkRun: null, sessionId: 7 }), true);
  assert.equal(valueTotalSettling({ isProgressive: false, bulkRun: null, sessionId: 7 }), false);
});
