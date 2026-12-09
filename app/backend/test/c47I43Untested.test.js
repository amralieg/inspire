// c47 i43 (INS-AMR-21 follow-up): backend tests for asks the coverage map listed with no automated test. Each name starts with its REQ id.
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');
const { createExecuteSql } = require('../lib/sqlStatements');

test('REQ-296: the Permission Required sentence names a group as the subject ("People in <group> open the App ... with their own access"), never "<group> opens"', () => {
  const sentence = I.opensAppSentence('admins', 'inspire-app');
  assert.equal(sentence, 'People in admins open the App inspire-app and read its data with their own access, so they need these grants.');
  assert.doesNotMatch(sentence, /^admins opens/);
  assert.match(I.opensAppSentence('pat@example.com', 'inspire-app'), /^pat@example\.com opens the App inspire-app/);
});

test('REQ-BIG-01: a 529 use case run whose rows pass the 26214400 byte inline cap is read again as EXTERNAL_LINKS and returns all 529 rows', async () => {
  const rows = Array.from({ length: 529 }, (_, i) => [`N${i}`, 'x'.repeat(60000)]);
  assert.ok(JSON.stringify(rows).length > 26214400, 'the synthetic run is over the inline cap');
  const submitted = [];
  const dbFetch = async (_h, _t, apiPath, options = {}) => {
    assert.equal(options.method, 'POST', `unexpected ${apiPath}`);
    const { disposition } = JSON.parse(options.body);
    submitted.push(disposition);
    if (disposition === 'INLINE') return { ok: true, json: async () => ({ statement_id: 'big', status: { state: 'FAILED', error: { message: 'Inline byte limit exceeded. Statements executed with disposition=INLINE can have a result size of at most 26214400 bytes' } } }) };
    return { ok: true, json: async () => ({ statement_id: 'big', status: { state: 'SUCCEEDED' }, result: { external_links: [{ chunk_index: 0, external_link: 'https://store.example/all' }] } }) };
  };
  const exec = createExecuteSql(dbFetch, { fetchExternal: async () => ({ ok: true, json: async () => rows }) });
  const got = await exec('h', 't', 'wh', 'SELECT * FROM main.inspire.use_cases');
  assert.deepEqual(submitted, ['INLINE', 'EXTERNAL_LINKS']);
  assert.equal(got.result.data_array.length, 529);
});
