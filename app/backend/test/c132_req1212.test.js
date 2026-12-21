// REQ-1212: an App installed by the workspace installer skips the Setup Wizard: /api/defaults reports it before the App is shown. The must-keep:
// an App missing any one of the platform credential, the warehouse or the tracking database still asks for a connection.
const test = require('node:test');
const assert = require('node:assert/strict');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');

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
const FULL = { DATABRICKS_TOKEN: 'installer-token', INSPIRE_WAREHOUSE_ID: 'wh1', INSPIRE_DATABASE: 'cat.inspire' };

test('REQ-1212: the installed App reports envSkipsSetupWizard true', async () => {
  assert.equal((await defaultsWith(FULL)).envSkipsSetupWizard, true);
});

for (const missing of ['DATABRICKS_TOKEN', 'INSPIRE_WAREHOUSE_ID', 'INSPIRE_DATABASE']) {
  test(`REQ-1212 keep: without ${missing} the App still asks for a connection`, async () => {
    const env = { ...FULL, DATABRICKS_TOKEN: FULL.DATABRICKS_TOKEN };
    delete env[missing];
    assert.notEqual((await defaultsWith(env)).envSkipsSetupWizard, true);
  });
}
