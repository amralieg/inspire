import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { valueTotalSettling } from '../../src/lib/valueBulk.js';

test('REQ-1571: the Review total is provisional while this session value run goes, finished runs included, and steady once saved', () => {
  assert.equal(valueTotalSettling({ isProgressive: false, bulkRun: { sessionId: '7', running: true }, sessionId: 7 }), true);
  assert.equal(valueTotalSettling({ isProgressive: false, bulkRun: { sessionId: '7', running: false }, sessionId: 7 }), false);
  assert.equal(valueTotalSettling({ isProgressive: false, bulkRun: { sessionId: '8', running: true }, sessionId: 7 }), false);
  assert.equal(valueTotalSettling({ isProgressive: true, bulkRun: null, sessionId: 7 }), true);
});

test('REQ-1571: the Results page marks its total with valueTotalSettling', () => {
  const page = fs.readFileSync(new URL('../../src/pages/ResultsPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /valueTotalSettling\(\{/);
});
