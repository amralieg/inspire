const test = require('node:test');
const assert = require('node:assert/strict');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');

test('the running App serves the release tag the installer stamped, so every surface can show it (REQ-234)', async () => {
  const workspace = await fakeWorkspace(() => null);
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, INSPIRE_RELEASE_TAG: 'v1.5.3-rc.2' });
    const defaults = await (await fetch(`${inspire.url}/api/defaults`)).json();
    const health = await (await fetch(`${inspire.url}/api/health`)).json();
    assert.equal(defaults.agentVersion, 'v1.5.3-rc.2');
    assert.equal(health.agentVersion, 'v1.5.3-rc.2');
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
});
