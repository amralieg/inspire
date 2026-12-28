// D-UGW-4A: after deploy the App makes the live model call itself, with its own token, and records the result the installer reads.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { MODEL_CHECK_ROUTE } = require('../lib/modelAccess');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const record = async () => (await S.request('GET', MODEL_CHECK_ROUTE.path)).data[MODEL_CHECK_ROUTE.field];

test('a fresh App reports pending until its own startup check has run', async () => {
  S.reset({ notebookPresent: true });
  assert.deepEqual(await record(), { state: 'pending' });
});

test('the startup self-check calls the model with the App token (never a person token) and records a blocked result with the admin steps', async () => {
  S.reset({ notebookPresent: true, modelDenied: true });
  await S.startServer();
  await require('../server').selfCheckModelAccess();
  const got = await record();
  assert.equal(got.state, 'checked');
  assert.equal(got.blocked, true);
  assert.ok(got.steps.length > 0, 'the exact admin steps are recorded');
  assert.ok(S.state.modelProbeTokens.length > 0, 'a live model call was made');
  assert.deepEqual([...new Set(S.state.modelProbeTokens)], [S.APP_TOKEN]);
});

test('the startup self-check records a working model after access is granted', async () => {
  S.reset({ notebookPresent: true, modelDenied: false });
  await S.startServer();
  await require('../server').selfCheckModelAccess();
  const got = await record();
  assert.equal(got.state, 'checked');
  assert.equal(got.blocked, false);
  assert.equal(got.callable, 'databricks-claude-sonnet-4-6');
  assert.deepEqual([...new Set(S.state.modelProbeTokens)], [S.APP_TOKEN]);
});

test('the server runs the self-check when it starts listening', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const listen = src.slice(src.indexOf('const server = app.listen(PORT'));
  assert.match(listen, /selfCheckModelAccess\(\)\.catch/);
});
