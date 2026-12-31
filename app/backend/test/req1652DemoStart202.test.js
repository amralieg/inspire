const test = require('node:test');
const assert = require('node:assert/strict');

test.after(() => require('./support/serverApp').stopServer());

test('REQ-1652: POST /api/demo-data/start answers 202 with a launch id for an App manager on a fresh install, never 403', async () => {
  const S = require('./support/serverApp');
  S.reset({ notebookPresent: true, managers: ['boss@example.com'], importOk: true, folders: { '/Shared': { writers: '*' } } });
  const got = await S.request('POST', '/api/demo-data/start', { person: 'boss@example.com', body: { business_name: 'Example Org', description: 'A sample business', inspire_database: S.APP_DB } });
  assert.equal(got.status, 202, got.text);
  assert.ok(got.data.launch_id, got.text);
  let done = got;
  for (let i = 0; i < 50 && done.status === 202; i += 1) {
    await new Promise((r) => setTimeout(r, 100));
    done = await S.request('GET', `/api/run/launch/${got.data.launch_id}`, { person: 'boss@example.com' });
  }
  assert.notEqual(done.status, 403, done.text);
  assert.equal(done.status, 200, done.text);
});
