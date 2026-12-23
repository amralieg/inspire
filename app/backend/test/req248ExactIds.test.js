// REQ-248: the agent JSON readers keep a 19-digit id byte for byte (the exactJsonSites rule the merged builds broke).
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseResultsJson } = require('../lib/runSummary');

const SID = '2222222222222222222';

test('REQ-248 must-fail: a plain JSON.parse rounds the id, the App reader does not', () => {
  const text = `{"_source_session_id": ${SID}}`;
  assert.notEqual(String(JSON.parse(text)._source_session_id), SID);
  assert.equal(parseResultsJson(text)._source_session_id, SID);
});

test('REQ-248 must-keep: ordinary values still read as they were written', () => {
  const r = parseResultsJson('{"n": 3, "name": "x", "ok": true}');
  assert.deepEqual([r.n, r.name, r.ok], [3, 'x', true]);
});
