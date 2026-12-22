'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const classify = (person, body = {}) => S.request('POST', '/api/inspire/scope/classify', { person, body: { warehouse_id: S.APP_WAREHOUSE, ...body } });
const denied = (sql) => (/information_schema/i.test(sql) ? { statement_id: 's1', status: { state: 'FAILED', error: { message: '[INSUFFICIENT_PERMISSIONS] Insufficient privileges: User does not have USE CATALOG on Catalog \'locked\'.' } } } : null);

test('REQ-313: a catalog the person cannot read answers 403 with the Permission Required grants, not a plain 502', async () => {
  S.reset();
  await S.startServer();
  S.state.sqlHook = denied;
  const got = await classify('denied@example.com', { catalogs: ['locked'] });
  assert.equal(got.status, 403, `${got.status} ${got.text}`);
  assert.ok(Array.isArray(got.data.permissions) && got.data.permissions.length > 0, got.text);
});

test('REQ-313: a classify failure that is not an access denial stays a plain error', async () => {
  S.reset();
  S.state.sqlHook = (sql) => (/information_schema/i.test(sql) ? { statement_id: 's1', status: { state: 'FAILED', error: { message: 'the warehouse is starting' } } } : null);
  const got = await classify('plain@example.com', { catalogs: ['locked'] });
  assert.notEqual(got.status, 403, got.text);
  assert.equal(got.data.permissions, undefined);
});
