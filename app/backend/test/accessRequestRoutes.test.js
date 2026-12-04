// REQ-311: the two Request for Access routes, driven through the registered App. The check reads the destinations with the App token (REQ-645 supersedes SEC-02); nothing is sent when no destination is set; the send needs a signed-in person.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

const WHO = 'nonowner@example.com';
const GRANTS = [`GRANT SELECT ON TABLE \`main\`.\`s\`.\`orders\` TO \`${WHO}\``];

test.after(() => S.stopServer());

test('a signed-in person checks Request for Access, read with the App token (REQ-645), and nothing is posted when no destination is set', async () => {
  S.reset();
  const got = await S.request('POST', '/api/access-request/check', { person: WHO, body: { statements: GRANTS } });
  assert.equal(got.status, 200, got.text);
  assert.equal(got.data.offered, false, 'no destination set in the fake workspace');
  const reads = S.state.calls.filter((c) => c.path.startsWith('/api/3.0/rfa/destinations/'));
  assert.ok(reads.length > 0, 'the destination of the table was read');
  assert.deepEqual([...new Set(reads.map((c) => c.token))], [S.APP_TOKEN], 'REQ-645: read with the App token, the person token never holds unity-catalog');
  assert.equal(S.state.calls.some((c) => c.method === 'POST' && c.path === '/api/3.0/rfa/requests'), false);
});

test('the send route makes no request when the signed-in person has no token, and the App never sends one for a person', async () => {
  S.reset();
  const got = await S.request('POST', '/api/access-request', { person: WHO, signedIn: false, body: { statements: GRANTS } });
  assert.notEqual(got.status, 500, got.text);
  assert.equal(S.state.calls.some((c) => c.method === 'POST' && c.path === '/api/3.0/rfa/requests'), false);
});

// c36 (C36-W11-03): Try again posts {objects: [{type, full_name}]} as the frontend builds it; each of CATALOG, SCHEMA and TABLE is answered with results.
test('the check route answers Try again objects (CATALOG, SCHEMA, TABLE) with results, never 400', async () => {
  S.reset();
  const objects = [{ type: 'CATALOG', full_name: 'main' }, { type: 'SCHEMA', full_name: 'main.s' }, { type: 'TABLE', full_name: 'main.s.orders' }];
  const got = await S.request('POST', '/api/access-request/check', { person: WHO, body: { objects } });
  assert.equal(got.status, 200, got.text);
  assert.deepEqual(got.data.results.map((r) => [r.type, r.full_name]), objects.map((o) => [o.type, o.full_name]));
});
