const test = require('node:test');
const assert = require('node:assert/strict');
const { createSourceAccess } = require('../lib/sourceAccess');

const reply = (status, body) => ({ ok: status < 400, status, text: async () => JSON.stringify(body) });
const record = { mode: 'sp', app_name: 'built-app', objects: true, views: [], tables: [] };

function setup(builtId) {
  const sql = [];
  const dbFetch = async (host, token, path) => {
    if (path.includes('/apps/')) return reply(200, { service_principal_client_id: builtId, service_principal_name: 'built' });
    if (path.includes('/scim/')) return reply(200, { applicationId: 'host-sp', displayName: 'host' });
    return reply(404, {});
  };
  const executeSql = async (h, t, w, s) => { sql.push(s); return []; };
  const SA = createSourceAccess({ executeSql, sqlResultToObjects: (r) => r, dbFetch, appToken: async () => 'host-token', logger: { warn() {} } });
  const req = { dbHost: 'https://ws.example', dbToken: 'p', dbTokenKind: 'person', headers: { 'x-forwarded-access-token': 'person-token' } };
  return { SA, req, sql };
}

test('REQ-178: a grant is refused when the built App runs as the host identity', async () => {
  const { SA, req, sql } = setup('host-sp');
  await assert.rejects(SA.appReads(req, 'wh', record, true), (e) => e.statusCode === 409 && /same identity/.test(e.message));
  assert.equal(sql.filter((s) => /^GRANT/i.test(s)).length, 0);
});

test('REQ-178: a built App with its own principal passes the identity check', async () => {
  const { SA, req } = setup('built-sp');
  await assert.doesNotReject(SA.appReads(req, 'wh', record, true).catch((e) => { if (/same identity/.test(e.message)) throw e; }));
});
