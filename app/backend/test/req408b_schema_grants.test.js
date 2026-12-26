// REQ-408b (owner decision): a run that needs most tables of a schema asks at the schema; a minority stays table-level (SEC-01),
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

test('REQ-408b: 2 of 12 tables stay table requests, in one POST', async () => {
  const { call, posts } = workspace();
  await AR.sendObjectRequest({ call, who: WHO, person: { id: 'p1', principal_type: 'USER_PRINCIPAL' }, objects: objects(['t1', 't2']) });
  assert.equal(posts.length, 1);
  assert.deepEqual(asked(posts[0]), ['TABLE:main.s.t1', 'TABLE:main.s.t2']);
});

test('REQ-408b: exactly half is not a majority', async () => {
  const { call, posts } = workspace();
  await AR.sendObjectRequest({ call, who: WHO, person: { id: 'p1', principal_type: 'USER_PRINCIPAL' }, objects: objects(TABLES.slice(0, 6)) });
  assert.deepEqual(asked(posts[0]), TABLES.slice(0, 6).map((n) => `TABLE:main.s.${n}`));
});

test('D-GRAIN-3A: one picked table asks at its schema, a picked catalog asks at the catalog', async () => {
  const person = { id: 'p1', principal_type: 'USER_PRINCIPAL' };
  const one = workspace();
  await AR.sendObjectRequest({ call: one.call, who: WHO, person, objects: objects(['orders']) });
  assert.deepEqual(asked(one.posts[0]), ['SCHEMA:main.s']);
  const whole = workspace();
  await AR.sendObjectRequest({ call: whole.call, who: WHO, person, objects: [{ type: 'CATALOG', full_name: 'main', need: ['person'] }] });
  assert.deepEqual(asked(whole.posts[0]), ['CATALOG:main']);
});
