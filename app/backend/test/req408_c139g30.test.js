// REQ-408 (c139g30): a run needing most tables of a schema asks at the schema, one request, never one line per table.
// Runs the real sendObjectRequest path; the must-fail case plants the bad shape (table-per-line) and the check must reject it.
const test = require('node:test');
const assert = require('node:assert/strict');
const AR = require('../lib/accessRequest');

const WHO = 'pat@example.com';
const TABLES = Array.from({ length: 10 }, (_, i) => `t${i + 1}`);
const PERSON = { id: 'p1', principal_type: 'USER_PRINCIPAL' };

function workspace(listing) {
  const posts = [];
  const call = async (path, opts = {}) => {
    const url = new URL(`http://x${path}`);
    if (opts.method === 'POST') { posts.push(JSON.parse(opts.body)); return { ok: true, status: 200, data: {} }; }
    if (url.pathname === '/api/2.1/unity-catalog/tables') return listing();
    if (url.pathname.startsWith('/api/3.0/rfa/destinations/')) return { ok: true, status: 200, data: { destinations: [{ destination_id: 'o@example.com', destination_type: 'EMAIL' }] } };
    return { ok: true, status: 200, data: { Resources: [], destinations: [] } };
  };
  return { call, posts };
}
const objects = (names) => names.map((n) => ({ type: 'TABLE', full_name: `main.s.${n}`, need: ['person'] }));
const asked = (post) => post.requests.flatMap((r) => r.securable_permissions.map((p) => `${p.securable.type}:${p.securable.full_name}`));
const isSchemaLevel = (lines) => lines.length === 1 && lines[0].startsWith('SCHEMA:');
const listing = (n) => () => ({ ok: true, status: 200, data: { tables: Array.from({ length: n }, (_, i) => ({ name: `t${i + 1}` })) } });

test('REQ-408 must-keep: 9 of 10 tables ask ONE schema line through the real request path', async () => {
  const { call, posts } = workspace(listing(10));
  await AR.sendObjectRequest({ call, who: WHO, person: PERSON, objects: objects(TABLES.slice(0, 9)) });
  assert.equal(posts.length, 1);
  assert.ok(isSchemaLevel(asked(posts[0])), asked(posts[0]).join());
});

test('REQ-408 must-fail: when the schema listing is unreadable the request stays one line per table, and the schema check rejects it', async () => {
  const { call, posts } = workspace(() => ({ ok: false, status: 500, data: {} }));
  await AR.sendObjectRequest({ call, who: WHO, person: PERSON, objects: objects(TABLES.slice(0, 9)) });
  assert.equal(asked(posts[0]).length, 9);
  assert.equal(isSchemaLevel(asked(posts[0])), false, 'planted per-table shape must be caught');
});
