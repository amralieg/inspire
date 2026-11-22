// REQ-456 (FX-36): the App's billing grants are one list, shared with the installer through billing_grants.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { billingGrants } = require('../lib/useCaseAssets');

const SHARED = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'billing_grants.json'), 'utf8'));

test('billingGrants lists exactly the statements of the shared fixture for the principal', () => {
  const who = 'app-sp-id';
  assert.deepEqual(billingGrants(who), SHARED.statements.map((s) => s.replace(SHARED.principal_placeholder, who)));
  assert.deepEqual(billingGrants(''), []);
});
