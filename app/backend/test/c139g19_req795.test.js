// REQ-795: Request access calls the Request for Access API itself; it does not just open the Databricks page.
const test = require('node:test');
const assert = require('node:assert/strict');
const AR = require('../lib/accessRequest');

const WHO = 'signed-in@example.com';
const GRANT = `GRANT SELECT ON TABLE \`main\`.\`s\`.\`orders\` TO \`${WHO}\``;
const DEST = { ok: true, status: 200, data: { destinations: [{ destination_id: 'owner@example.com', destination_type: 'EMAIL' }] } };

const run = async (post) => {
  const calls = [];
  const call = async (path, opts = {}) => {
    const method = opts.method || 'GET';
    calls.push(`${method} ${path}`);
    if (method === 'GET' && path === '/api/3.0/rfa/destinations/table/main.s.orders') return DEST;
    if (method === 'POST' && path === '/api/3.0/rfa/requests') return post;
    return { ok: false, status: 404, data: {} };
  };
  const got = await AR.sendAccessRequest({ call, who: WHO, statements: [GRANT] });
  return { got, calls };
};

// The list of broken expectations for one run, empty when the ask holds.
const broken = ({ got, calls }) => [
  ...(calls.includes('POST /api/3.0/rfa/requests') ? [] : ['the API was never called']),
  ...(got.sent === true ? [] : ['the person was not told it was sent']),
];

test('must-fail: an API that refuses the request is caught (sent is not claimed)', async () => {
  const refused = await run({ ok: false, status: 403, data: { message: 'refused' } });
  assert.deepEqual(broken(refused), ['the person was not told it was sent']);
  assert.deepEqual(broken({ got: { sent: true }, calls: ['GET /x'] }), ['the API was never called']);
});

test('must-keep: Request access posts to the Request for Access API and reports it sent to the owner', async () => {
  const ok = await run({ ok: true, status: 200, data: {} });
  assert.deepEqual(broken(ok), []);
  assert.deepEqual(ok.got.destinations, ['owner@example.com']);
});
