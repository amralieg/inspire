'use strict';
// IPG-058: a catalog the person can pick in the run, whose App service principal cannot open it, must be refused at the run check,
// never later as permission denied at MVP start. The probe reads GET only; a catalog it cannot read is no opinion (ok null).
const test = require('node:test');
const assert = require('node:assert/strict');
const { runProbe } = require('../lib/capabilityCheck');

const SP = 'sp-app-id';
const grant = (...privileges) => ({ ok: true, status: 200, data: { privilege_assignments: [{ principal: SP, privileges: privileges.map((privilege) => ({ privilege })) }] } });

function probeWith({ schema, catalog }) {
  const get = async (path) => {
    if (path.startsWith('/api/2.1/jobs/list')) return { ok: true, status: 200, data: {} };
    if (path === '/api/2.0/preview/scim/v2/Me') return { ok: true, status: 200, data: { applicationId: SP, userName: 'p@example.com', groups: [] } };
    if (path.includes('/effective-permissions/schema/main.inspire')) return schema;
    if (path.includes('/effective-permissions/catalog/main')) return catalog;
    return { ok: false, status: 404, data: {} };
  };
  return runProbe({ get, getPerson: get, warehouseId: '', database: 'main.inspire' });
}
const outputOf = (rows) => rows.find((r) => r.kind === 'output_schema');

test('IPG-058 must-fail case: CREATE TABLE on the schema but no USE CATALOG on the catalog is refused, naming the catalog', async () => {
  const got = outputOf(await probeWith({ schema: grant('USE_SCHEMA', 'CREATE_TABLE'), catalog: grant('SELECT') }));
  assert.equal(got.ok, false);
  assert.match(got.text, /USE CATALOG/);
  assert.match(got.text, /main/);
});

test('IPG-058 must-keep: USE CATALOG (or ALL PRIVILEGES) on the catalog plus CREATE TABLE passes; an unreadable catalog is no opinion', async () => {
  assert.equal(outputOf(await probeWith({ schema: grant('CREATE_TABLE'), catalog: grant('USE_CATALOG') })).ok, true);
  assert.equal(outputOf(await probeWith({ schema: grant('CREATE_TABLE'), catalog: grant('ALL_PRIVILEGES') })).ok, true);
  assert.equal(outputOf(await probeWith({ schema: grant('CREATE_TABLE'), catalog: { ok: false, status: 403, data: {} } })).ok, true);
});
