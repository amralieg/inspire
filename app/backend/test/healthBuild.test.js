const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');

async function healthWith(buildInfoFile) {
  const workspace = await fakeWorkspace(() => null);
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, INSPIRE_BUILD_INFO_FILE: buildInfoFile });
    const health = await (await fetch(`${inspire.url}/api/health`)).json();
    const defaults = await (await fetch(`${inspire.url}/api/defaults`)).json();
    assert.deepEqual(defaults.build, health.build, '/api/defaults carries the same build stamp as /api/health');
    return health;
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
}

test('/api/health reports the commit the package was stamped with, and keeps agentVersion', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'inspire-build-'));
  const file = path.join(dir, 'build-info.json');
  const sha = '0123456789abcdef0123456789abcdef01234567';
  fs.writeFileSync(file, JSON.stringify({ sha, shortSha: sha.slice(0, 7), builtAt: '2026-01-02T03:04:05.000Z' }));
  try {
    const health = await healthWith(file);
    assert.deepEqual(health.build, { sha, shortSha: '0123456', builtAt: '2026-01-02T03:04:05.000Z' });
    assert.match(health.agentVersion, /^v\d/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('/api/health says null for every build field when nothing was stamped', async () => {
  const health = await healthWith(path.join(os.tmpdir(), 'inspire-no-such-build-info.json'));
  assert.deepEqual(health.build, { sha: null, shortSha: null, builtAt: null });
});
