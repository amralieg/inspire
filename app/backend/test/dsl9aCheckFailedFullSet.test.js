const test = require('node:test');
const assert = require('node:assert/strict');
const { createSourceAccess } = require('../lib/sourceAccess');
const I = require('../lib/inspireImplement');
const { appReadPermissions } = require('../lib/permissions');

const SP = 'sp-app-id';
const TABLE = 'main.s.orders';
const unverified = () => createSourceAccess({ executeSql: async () => [], sqlResultToObjects: (r) => r, dbFetch: async () => ({ ok: false }), appToken: async () => '', logger: { warn() {} } });

test('D-SL-9A: when the App access check itself cannot run, Permission Required lists the full set for the App', async () => {
  const was = process.env.DATABRICKS_CLIENT_ID;
  process.env.DATABRICKS_CLIENT_ID = SP;
  try {
    const found = await unverified().sourceAccess({ dbHost: 'https://ws.example', headers: {} }, 'wh', [TABLE], 'discover');
    for (const [privilege] of I.IMPLEMENT_SOURCE_NEEDS) {
      assert.ok(found.app_unreadable.grants.some((g) => g.includes(`GRANT ${privilege} `)), `${privilege} missing: ${JSON.stringify(found.app_unreadable.grants)}`);
    }
    const { permissions } = appReadPermissions(found, SP);
    assert.equal(permissions.length, 1);
    assert.equal(permissions[0].principal, SP);
  } finally {
    if (was === undefined) delete process.env.DATABRICKS_CLIENT_ID; else process.env.DATABRICKS_CLIENT_ID = was;
  }
});
