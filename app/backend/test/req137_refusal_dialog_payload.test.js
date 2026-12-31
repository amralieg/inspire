const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { sendFailure } = require('../lib/permissionError');

const busUrl = pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', 'permissionBus.js')).href;
const DENIED = "[PERMISSION_DENIED] User does not have USE SCHEMA on Schema 'c.s'.";
const res = () => ({ req: { headers: { 'x-forwarded-email': 'pat@example.com' } }, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } });

// REQ-137: a refusal on any permission refusal (Data Filters included) answers 403 with the structured grants the shared Permission Required dialog shows with Copy.
test('REQ-137 must-fail: a refused read answers 403 with the exact GRANT for the signed-in person, and Copy carries it', async () => {
  const { copyText } = await import(busUrl);
  const r = res();
  sendFailure(r, 500, 'Access to the schema was refused', null, DENIED);
  assert.equal(r.code, 403);
  assert.deepEqual(r.body.permissions[0].statements, ['GRANT USE CATALOG ON CATALOG `c` TO `pat@example.com`', 'GRANT USE SCHEMA ON SCHEMA `c`.`s` TO `pat@example.com`']);
  assert.match(copyText(r.body.permissions), /GRANT USE SCHEMA ON SCHEMA `c`\.`s` TO `pat@example.com`/);
});

test('REQ-137 must-keep: a failure that is not a refusal keeps its status and opens no dialog', () => {
  const r = res();
  sendFailure(r, 500, 'The table list timed out', null, 'The table list timed out');
  assert.equal(r.code, 500);
  assert.equal(r.body.permissions, undefined);
});
