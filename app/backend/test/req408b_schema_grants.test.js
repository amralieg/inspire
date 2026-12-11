// REQ-408b, superseded by REQ-408 (D-C62-13): a run that needs any table of a schema asks at the schema, whatever the share,
// kept in the one batched Request for Access POST.
const test = require('node:test');
const assert = require('node:assert/strict');
const AR = require('../lib/accessRequest');

const WHO = 'pat@example.com';
const TABLES = Array.from({ length: 12 }, (_, i) => `t${i + 1}`);
const dest = (id) => ({ ok: true, status: 200, data: { destinations: [{ destination_id: id, destination_type: 'EMAIL' }] } });

function workspace(owners = {}) {
  const posts = [];
  const call = async (path, opts = {}) => {
    const url = new URL(`http://x${path}`);
    if (opts.method === 'POST') { posts.push(JSON.parse(opts.body)); return { ok: true, status: 200, data: {} }; }
    if (url.pathname === '/api/2.1/unity-catalog/tables') return { ok: true, status: 200, data: { tables: TABLES.map((name) => ({ name })) } };
    if (url.pathname.startsWith('/api/2.0/preview/scim/v2/')) return { ok: true, status: 200, data: { Resources: [] } };
    const hit = /^\/api\/3\.0\/rfa\/destinations\/(?:table|schema|catalog)\/(?:main\.s\.(\w+)|.*)$/.exec(url.pathname);
    if (hit) return dest(owners[hit[1]] || 'owner@example.com');
    return { ok: true, status: 200, data: { destinations: [] } };
  };
  return { call, posts };
}
const objects = (names) => names.map((n) => ({ type: 'TABLE', full_name: `main.s.${n}`, need: ['person'] }));
const asked = (post) => post.requests.flatMap((r) => r.securable_permissions.map((p) => `${p.securable.type}:${p.securable.full_name}`));

test('REQ-408b: 10 of 12 tables of a schema make ONE POST holding the SCHEMA object, not ten table requests', async () => {
  const { call, posts } = workspace();
  const got = await AR.sendObjectRequest({ call, who: WHO, person: { id: 'p1', principal_type: 'USER_PRINCIPAL' }, objects: objects(TABLES.slice(0, 10)) });
  assert.equal(posts.length, 1);
  assert.deepEqual(asked(posts[0]), ['SCHEMA:main.s']);
  assert.equal(got.results.length, 10, 'each picked table still gets its answer');
  assert.ok(got.results.every((r) => r.sent && r.type === 'TABLE'));
});

test('REQ-408: 2 of 12 tables are one SCHEMA request, in one POST', async () => {
  const { call, posts } = workspace();
  await AR.sendObjectRequest({ call, who: WHO, person: { id: 'p1', principal_type: 'USER_PRINCIPAL' }, objects: objects(['t1', 't2']) });
  assert.equal(posts.length, 1);
  assert.deepEqual(asked(posts[0]), ['SCHEMA:main.s']);
});

test('REQ-408: exactly half of a schema is also one SCHEMA request', async () => {
  const { call, posts } = workspace();
  await AR.sendObjectRequest({ call, who: WHO, person: { id: 'p1', principal_type: 'USER_PRINCIPAL' }, objects: objects(TABLES.slice(0, 6)) });
  assert.deepEqual(asked(posts[0]), ['SCHEMA:main.s']);
});
