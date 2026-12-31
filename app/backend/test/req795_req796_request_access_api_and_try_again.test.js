// REQ-795: Request access calls the Request for Access API (no tab opened). REQ-796: Try again re-reads access beside it and sends nothing.
const test = require('node:test');
const assert = require('node:assert/strict');
const AR = require('../lib/accessRequest');

const WHO = 'signed-in@example.com';
const GRANT = `GRANT SELECT ON TABLE \`main\`.\`s\`.\`orders\` TO \`${WHO}\``;
const DEST = { destinations: [{ destination_id: 'owner@example.com', destination_type: 'EMAIL' }] };
function fakeCall(answers) {
  const calls = [];
  const call = async (path, opts = {}) => {
    const method = opts.method || 'GET';
    calls.push({ path, method });
    return answers[`${method} ${path}`] || { ok: false, status: 404, data: {} };
  };
  return { call, calls };
}

test('REQ-795 Request access is sent through the API (a POST to rfa/requests), not by opening Databricks', async () => {
  const { call, calls } = fakeCall({
    'GET /api/3.0/rfa/destinations/table/main.s.orders': { ok: true, status: 200, data: DEST },
    'POST /api/3.0/rfa/requests': { ok: true, status: 200, data: {} },
  });
  const got = await AR.sendAccessRequest({ call, who: WHO, statements: [GRANT] });
  assert.equal(got.sent, true);
  assert.deepEqual(got.destinations, ['owner@example.com']);
  assert.equal(calls.filter((c) => c.method === 'POST' && c.path === '/api/3.0/rfa/requests').length, 1);
});

test('REQ-796 Try again re-reads access per object and sends nothing; a request that is still not readable stays unreadable', async () => {
  const { call, calls } = fakeCall({
    'GET /api/2.1/unity-catalog/tables/main.s.orders?include_browse=true': { ok: false, status: 403, data: { message: 'PERMISSION_DENIED' } },
    'GET /api/2.1/unity-catalog/tables/main.s.items?include_browse=true': { ok: true, status: 200, data: { full_name: 'main.s.items' } },
  });
  const got = await AR.readableNow(call, [{ type: 'TABLE', full_name: 'main.s.orders' }, { type: 'TABLE', full_name: 'main.s.items' }]);
  assert.deepEqual(got.results.map((r) => r.readable), [false, true]);
  assert.ok(calls.every((c) => c.method === 'GET'), 'Try again never POSTs a request');
});
