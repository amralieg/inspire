// REQ-1285 REQ-1299: a walk that deliberately probes a refused endpoint names the expected 4xx; only those leave the bad list, anything else still fails the row.
const test = require('node:test');
const assert = require('node:assert');
test('expectedBad removes only named 4xx and their console lines', async () => {
  const { applyExpectedBad } = await import('../../scripts/live_walk/rowwalk.mjs');
  const log = {
    badResponses: ['403 POST /api/run/check', '500 GET /api/x', '403 POST /api/run/check'],
    consoleErrors: ['Failed to load resource: the server responded with a status of 403 ()', 'TypeError: boom'],
  };
  const out = applyExpectedBad(log, ['403 POST /api/run/check']);
  assert.deepStrictEqual(out.badResponses, ['500 GET /api/x', '403 POST /api/run/check']);
  assert.deepStrictEqual(out.consoleErrors, ['TypeError: boom']);
  assert.deepStrictEqual(applyExpectedBad(log, undefined).badResponses, log.badResponses);
});
