const test = require('node:test');
const assert = require('node:assert/strict');
const { installerDataCatalogs } = require('../lib/installerDataCatalogs');
const { startInspire } = require('./support/serverProcess');

test('the installer catalog setting is read as the pick order, and every blank or unusable value means no setting (REQ-359)', () => {
  assert.deepEqual(installerDataCatalogs('["sales","hr"]'), ['sales', 'hr'], 'the pick order is kept');
  assert.deepEqual(installerDataCatalogs(' ["sales", "  ", "hr"] '), ['sales', 'hr'], 'blank names are dropped');
  for (const raw of [undefined, null, '', '   ', '[]', '["  "]', 'not json', '{"a":"sales"}', '"sales"', 'null', '["sales", 5]', '[null]']) {
    assert.equal(installerDataCatalogs(raw), null, `${JSON.stringify(raw)} means every catalog, not an empty list (must-exclude)`);
  }
});

test('/api/defaults hands the installer catalog list to the App, and says null when the install carried none (REQ-359)', async () => {
  const withList = await startInspire({ INSPIRE_DATA_CATALOGS: '["sales","hr"]' });
  try {
    const defaults = await (await fetch(`${withList.url}/api/defaults`)).json();
    assert.deepEqual(defaults.installerDataCatalogs, ['sales', 'hr']);
  } finally {
    await withList.stop();
  }
  const without = await startInspire({});
  try {
    const defaults = await (await fetch(`${without.url}/api/defaults`)).json();
    assert.equal(defaults.installerDataCatalogs, null, 'an older install shows every catalog, as before');
  } finally {
    await without.stop();
  }
});

test('/api/defaults says envSkipsSetupWizard only when the App has host, platform auth, warehouse and database, so an installer-made App never asks for a workspace connection (REQ-C47-006)', async () => {
  const wired = { DATABRICKS_HOST: 'https://example.cloud.databricks.com', DATABRICKS_TOKEN: 'tok', INSPIRE_WAREHOUSE_ID: 'wh1', INSPIRE_DATABASE: 'main.inspire' };
  const seen = async (env) => {
    const app = await startInspire(env);
    try {
      return (await (await fetch(`${app.url}/api/defaults`)).json()).envSkipsSetupWizard;
    } finally {
      await app.stop();
    }
  };
  assert.equal(await seen(wired), true, 'a fully wired install skips the wizard');
  for (const drop of ['INSPIRE_WAREHOUSE_ID', 'INSPIRE_DATABASE', 'DATABRICKS_TOKEN', 'DATABRICKS_HOST']) {
    const { [drop]: _gone, ...rest } = wired;
    assert.equal(await seen(rest), false, `without ${drop} the App would open on the connection wizard (must-exclude)`);
  }
});
