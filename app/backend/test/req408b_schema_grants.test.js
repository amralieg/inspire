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

// REQ-408 (run check): the Permission Required dialog of a refused run check asks at the schema when most of its tables are unreadable.
const U = require('../lib/ucReads');
const PERSON = 'pat@example.com';
function runCheckWorkspace(total) {
  const names = Array.from({ length: total }, (_, i) => `t${i + 1}`);
  const reply = (status, body) => ({ ok: status < 300, status, text: async () => JSON.stringify(body), json: async () => body });
  return async (host, token, path) => {
    if (path.startsWith('/api/2.1/unity-catalog/tables?')) return reply(200, { tables: names.map((name) => ({ name, full_name: `main.s.${name}` })) });
    if (path.startsWith('/api/2.1/unity-catalog/tables/')) return reply(403, { error_code: 'PERMISSION_DENIED', message: 'User does not have SELECT on Table' });
    return reply(404, {});
  };
}
const person = () => ({ dbHost: 'https://ws.example', dbToken: 'tok', dbTokenKind: 'person', headers: { 'x-forwarded-email': PERSON, 'x-forwarded-access-token': 'tok' } });

test('REQ-408: a run check refused on 3 of 3 tables of a schema offers USE CATALOG, USE SCHEMA and one SELECT ON SCHEMA, no table line', async () => {
  const refusal = await U.runReadRefusal(runCheckWorkspace(3), person(), { tables: ['main.s.t1', 'main.s.t2', 'main.s.t3'] });
  const statements = refusal.permissions.flatMap((p) => p.statements);
  assert.ok(statements.some((s) => /^GRANT SELECT ON SCHEMA `main`\.`s` TO /.test(s)), JSON.stringify(statements));
  assert.deepEqual(statements.filter((s) => /ON TABLE/.test(s)), []);
  assert.ok(statements.some((s) => /^GRANT USE CATALOG ON CATALOG `main`/.test(s)) && statements.some((s) => /^GRANT USE SCHEMA ON SCHEMA `main`\.`s`/.test(s)));
});

test('REQ-408: a run check refused on 2 of 12 tables stays table-level (SEC-01)', async () => {
  const refusal = await U.runReadRefusal(runCheckWorkspace(12), person(), { tables: ['main.s.t1', 'main.s.t2'] });
  const statements = refusal.permissions.flatMap((p) => p.statements);
  assert.equal(statements.filter((s) => /ON TABLE/.test(s)).length, 2, JSON.stringify(statements));
  assert.deepEqual(statements.filter((s) => /ON SCHEMA `main`\.`s`/.test(s) && /SELECT/.test(s)), []);
});
