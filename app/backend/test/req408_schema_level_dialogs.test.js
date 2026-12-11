// REQ-408 (D-C62-13): "instead of adding SELECT on 10 tables in 1 schema, add select on the schema". Every Permission Required dialog and
// every Request for Access asks at the schema, never one line per table.
const test = require('node:test');
const assert = require('node:assert/strict');
const { permissionRequired } = require('../lib/permissions');
const AR = require('../lib/accessRequest');

const P = '`sp`';
const TEN = Array.from({ length: 10 }, (_, i) => `GRANT SELECT ON TABLE \`main\`.\`s\`.\`t${i}\` TO ${P}`);

test('REQ-408: a Permission Required dialog with 10 tables of one schema names one SELECT ON SCHEMA line', () => {
  const got = permissionRequired({ statements: TEN, principal: 'sp' });
  assert.deepEqual(got.statements, [`GRANT SELECT ON SCHEMA \`main\`.\`s\` TO ${P}`]);
  assert.equal(got.statements.filter((s) => / ON TABLE /.test(s)).length, 0);
});

test('REQ-408: a Request for Access for 10 picked tables asks one SCHEMA securable, with no per-table request', async () => {
  const posts = [];
  const call = async (path, opts = {}) => {
    if (opts.method === 'POST') { posts.push(JSON.parse(opts.body)); return { ok: true, status: 200, data: {} }; }
    if (path.startsWith('/api/2.0/preview/scim/v2/')) return { ok: true, status: 200, data: { Resources: [] } };
    if (path.startsWith('/api/2.1/unity-catalog/tables')) return { ok: true, status: 200, data: { tables: Array.from({ length: 100 }, (_, i) => ({ name: `x${i}` })) } };
    return { ok: true, status: 200, data: { destinations: [{ destination_id: 'o@example.com', destination_type: 'EMAIL' }] } };
  };
  const objects = TEN.map((_, i) => ({ type: 'TABLE', full_name: `main.s.t${i}`, need: ['person'] }));
  await AR.sendObjectRequest({ call, who: 'pat@example.com', person: { id: 'p1', principal_type: 'USER_PRINCIPAL' }, objects });
  const asked = posts.flatMap((b) => b.requests.flatMap((r) => r.securable_permissions.map((p) => `${p.securable.type}:${p.securable.full_name}`)));
  assert.deepEqual(asked, ['SCHEMA:main.s']);
});

test('REQ-408: a single picked table is also requested at its schema', async () => {
  const posts = [];
  const call = async (path, opts = {}) => {
    if (opts.method === 'POST') { posts.push(JSON.parse(opts.body)); return { ok: true, status: 200, data: {} }; }
    if (path.startsWith('/api/2.0/preview/scim/v2/')) return { ok: true, status: 200, data: { Resources: [] } };
    return { ok: true, status: 200, data: { destinations: [{ destination_id: 'o@example.com', destination_type: 'EMAIL' }] } };
  };
  await AR.sendObjectRequest({ call, who: 'pat@example.com', person: { id: 'p1', principal_type: 'USER_PRINCIPAL' }, objects: [{ type: 'TABLE', full_name: 'main.s.only', need: ['person'] }] });
  const asked = posts.flatMap((b) => b.requests.flatMap((r) => r.securable_permissions.map((p) => p.securable.type)));
  assert.deepEqual(asked, ['SCHEMA']);
});
