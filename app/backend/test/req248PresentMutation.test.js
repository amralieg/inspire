// REQ-248 (PRESENT): every App reader of agent JSON keeps a 19-digit id byte for byte.
// Must-keep: the three real readers. Must-fail: plain JSON.parse stubs standing in for them are caught by the same check.
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');
const { parseMaybeJson } = require('../lib/inspireJobParams');
const { parseResultsJson } = require('../lib/runSummary');

const SID = '2222222222222222222';
const TEXT = `{"_source_session_id": ${SID}}`;
const lossy = (readers) => Object.entries(readers).filter(([, read]) => String(read(TEXT)._source_session_id) !== SID).map(([name]) => name);

const real = {
  results: parseResultsJson,
  jobParams: parseMaybeJson,
  implementSpec: (text) => I.parseImplementRow({ spec_json: text }).spec_json,
};

test('REQ-248 must-keep: the real App readers keep the id exact', () => {
  assert.deepEqual(lossy(real), []);
});

test('REQ-248 planted: JSON.parse stubs for the readers are caught, each by name', () => {
  const stubs = Object.fromEntries(Object.keys(real).map((name) => [name, (text) => JSON.parse(text)]));
  assert.deepEqual(lossy(stubs), ['results', 'jobParams', 'implementSpec']);
});
