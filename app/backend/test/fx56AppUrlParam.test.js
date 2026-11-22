const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeInspireNotebookJobParams, buildDemoInspireDiscoveryParams, withInspireInstallParams } = require('../lib/inspireJobParams');

const PARAM = 'inspire_app_url';

function withAppUrl(value, run) {
  const saved = process.env.DATABRICKS_APP_URL;
  if (value === undefined) delete process.env.DATABRICKS_APP_URL;
  else process.env.DATABRICKS_APP_URL = value;
  try { return run(); } finally {
    if (saved === undefined) delete process.env.DATABRICKS_APP_URL;
    else process.env.DATABRICKS_APP_URL = saved;
  }
}

test('every launched run carries the App URL from the App runtime env, without a trailing slash', () => {
  withAppUrl('https://inspire-1.example.databricksapps.com/', () => {
    assert.equal(sanitizeInspireNotebookJobParams({ '00_business_name': 'Acme' })[PARAM], 'https://inspire-1.example.databricksapps.com');
    assert.equal(buildDemoInspireDiscoveryParams({ inspireDatabase: 'main._inspire', sessionId: '42' })[PARAM], 'https://inspire-1.example.databricksapps.com');
    assert.equal(withInspireInstallParams({})[PARAM], 'https://inspire-1.example.databricksapps.com');
  });
});

test('a bare host gets https and the param is absent when the App URL is unknown', () => {
  withAppUrl('inspire-1.example.databricksapps.com', () => {
    assert.equal(withInspireInstallParams({})[PARAM], 'https://inspire-1.example.databricksapps.com');
  });
  withAppUrl(undefined, () => {
    assert.equal(Object.prototype.hasOwnProperty.call(withInspireInstallParams({ [PARAM]: 'stale' }), PARAM), false);
  });
});
