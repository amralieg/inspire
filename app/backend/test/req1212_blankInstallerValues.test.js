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

test('REQ-1212: padded installer values still skip the wizard and are reported trimmed', async () => {
  const got = await defaultsWith({ ...FULL, INSPIRE_WAREHOUSE_ID: ' wh1\n', INSPIRE_DATABASE: 'cat.inspire ' });
  assert.equal(got.envSkipsSetupWizard, true);
  assert.equal(got.warehouseId, 'wh1');
  assert.equal(got.inspireDatabase, 'cat.inspire');
});

for (const blank of ['INSPIRE_WAREHOUSE_ID', 'INSPIRE_DATABASE']) {
  test(`REQ-1212: a blank ${blank} is not an installed value, the wizard still asks`, async () => {
    assert.notEqual((await defaultsWith({ ...FULL, [blank]: '  ' })).envSkipsSetupWizard, true);
  });
}
