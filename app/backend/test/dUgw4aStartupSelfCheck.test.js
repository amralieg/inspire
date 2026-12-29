const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { spawnSync } = require('child_process');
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

const INSTALLER_TEST_DIR = path.join(__dirname, '..', '..', 'installer', 'test');
const READER = `
import json, sys, types
sys.path.insert(0, ${JSON.stringify('INSTALLER_DIR')})
import support
setup = support.load_setup()
record = json.loads(sys.argv[1]); pendings = int(sys.argv[2])
sleeps, seen = [], []
setup.time = types.SimpleNamespace(sleep=sleeps.append)
def probe(url):
    seen.append(url)
    return (200, {setup.MODEL_CHECK_FIELD: {"state": "pending"} if len(seen) <= pendings else record})
out = {}
try:
    out["lines"] = setup.app_model_check({"app_defaults": probe}, "https://inspire.example.com")
except RuntimeError as exc:
    out["error"] = str(exc)
out["sleeps"] = sleeps; out["reads"] = len(seen); out["wait"] = setup.MODEL_CHECK_WAIT_S; out["route"] = setup.APP_DEFAULTS_ROUTE
print(json.dumps(out))
`.replace('INSTALLER_DIR', INSTALLER_TEST_DIR.replace(/\\/g, '/'));

const installerReads = (record, pendings) => {
  const run = spawnSync('python3', ['-c', READER, JSON.stringify(record), String(pendings)], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout.trim().split('\n').pop());
};

test('the installer waits through pending, reads the record the App itself stored, and ends red with the exact admin steps when blocked', async () => {
  S.reset({ notebookPresent: true, modelDenied: true });
  await S.startServer();
  await require('../server').selfCheckModelAccess();
  const stored = await record();
  assert.equal(stored.blocked, true);
  const got = installerReads(stored, 3);
  assert.equal(got.route, MODEL_CHECK_ROUTE.path, 'the installer reads the route the App serves');
  assert.equal(got.reads, 4, 'the installer read three pending answers, then the stored record');
  assert.deepEqual(got.sleeps, [got.wait, got.wait, got.wait], 'it waited between the reads');
  assert.ok(got.error, 'the install ends red');
  for (const step of stored.steps) assert.ok(got.error.includes(step), `the red end names the step: ${step}`);
  assert.ok(got.error.includes(stored.principal));
});

test('the installer reads the record of a working model without ending red', async () => {
  S.reset({ notebookPresent: true, modelDenied: false });
  await S.startServer();
  await require('../server').selfCheckModelAccess();
  const stored = await record();
  assert.equal(stored.blocked, false);
  const got = installerReads(stored, 0);
  assert.equal(got.error, undefined);
  assert.equal(got.reads, 1);
  assert.ok(got.lines.join('\n').includes(stored.callable), 'the installer names the model the App calls');
});

test('the Start run check shows the same admin steps the App recorded at startup, for the same principal', async () => {
  S.reset({ notebookPresent: true, modelDenied: true });
  await S.startServer();
  await require('../server').selfCheckModelAccess();
  const stored = await record();
  assert.equal(stored.blocked, true);
  const params = { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': '7101' };
  const got = await S.request('POST', '/api/run/check', { body: { params } });
  assert.equal(got.status, 200, got.text);
  const shown = got.data.permissions.flatMap((p) => p.instructions);
  for (const step of stored.steps) assert.ok(shown.includes(step), `Start shows the recorded step: ${step}`);
  assert.ok(got.data.permissions.some((p) => p.principal === stored.principal), 'for the principal the App recorded');
});
