'use strict';
// REQ-067 / REQ-101: the data walk's verdict for a page ignores the walker's own earlier probes, and a probe id comes from the full reply.
const test = require('node:test');
const assert = require('node:assert/strict');

test('REQ-101: ownOf returns only what was logged during the visit (must-fail on the base: a mark taken once leaked the first session probes into the second page)', async () => {
  const { ownOf } = await import('../../scripts/live_walk/dataProbe.mjs');
  const log = { consoleErrors: [], badResponses: [] };
  log.badResponses.push('400 GET /api/inspire/implement/status'); // a probe of the previous session
  const own = await ownOf(log, async () => {});
  assert.deepEqual(own.badResponses, []);
  const bad = await ownOf(log, async () => { log.badResponses.push('500 GET /x'); log.consoleErrors.push('boom'); });
  assert.deepEqual(bad.badResponses, ['500 GET /x']);
  assert.deepEqual(bad.consoleErrors, ['boom']);
});

test('REQ-067: firstUcId reads the id of a reply longer than 3500 characters; a bad body gives an empty id (must-fail on the base: the sliced text did not parse)', async () => {
  const { firstUcId } = await import('../../scripts/live_walk/dataProbe.mjs');
  const rows = [{ id: 'UC001', pad: 'x'.repeat(5000) }, { id: 'UC002' }];
  assert.equal(firstUcId(JSON.stringify({ usecases: rows })), 'UC001');
  assert.equal(firstUcId(JSON.stringify({ usecases: rows }).slice(0, 3500)), '');
  assert.equal(firstUcId('not json'), '');
});
