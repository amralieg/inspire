// REQ-C47-006: an App the installer set up (platform auth, host, warehouse and tracking database from its environment) never asks the person
// for a workspace connection: GET /api/defaults says envSkipsSetupWizard is true, and carries the installer's warehouse and database.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

test('REQ-C47-006: /api/defaults reports envSkipsSetupWizard true for an App installed with the workspace installer', async () => {
  S.reset();
  const got = await S.request('GET', '/api/defaults', { person: 'nonowner@example.com' });
  assert.equal(got.status, 200, got.text);
  assert.equal(got.data.envSkipsSetupWizard, true, got.text);
  assert.equal(got.data.warehouseId, S.APP_WAREHOUSE);
  assert.equal(got.data.inspireDatabase, S.APP_DB);
});
