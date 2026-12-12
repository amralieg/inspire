const test = require('node:test');
const assert = require('node:assert/strict');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');

// REQ-C47-006: an App deployed by the workspace installer (host, platform auth, warehouse and tracking database in its environment) never asks for a workspace connection.
async function defaultsWith(env) {
  const workspace = await fakeWorkspace(() => null);
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, ...env });
    return await (await fetch(`${inspire.url}/api/defaults`)).json();
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
}

test('C47-006: /api/defaults reports envSkipsSetupWizard true when the installer set the platform credential, warehouse and tracking database', async () => {
  const defaults = await defaultsWith({ DATABRICKS_TOKEN: 'installer-token', INSPIRE_WAREHOUSE_ID: 'wh1', INSPIRE_DATABASE: 'cat.inspire' });
  assert.equal(defaults.envSkipsSetupWizard, true);
});

test('C47-006: without the warehouse, the tracking database or the platform credential the App still asks for a connection (must-keep)', async () => {
  const full = { DATABRICKS_TOKEN: 'installer-token', INSPIRE_WAREHOUSE_ID: 'wh1', INSPIRE_DATABASE: 'cat.inspire' };
  for (const missing of ['DATABRICKS_TOKEN', 'INSPIRE_WAREHOUSE_ID', 'INSPIRE_DATABASE']) {
    const defaults = await defaultsWith({ ...full, [missing]: '' });
    assert.equal(defaults.envSkipsSetupWizard, false, `${missing} missing`);
  }
});
