// D-RFA-2A (Amr): Request access is sent in the App when the API allows, else Databricks' own Request access form for the schema opens.
const test = require('node:test');
const assert = require('node:assert/strict');
const AR = require('../lib/accessRequest');

const WHO = 'signed-in@example.com';
const GRANT = `GRANT SELECT ON TABLE \`main\`.\`s\`.\`orders\` TO \`${WHO}\``;
const HOST = 'https://workspace.example.com';
const DEST = { ok: true, status: 200, data: { destinations: [{ destination_id: 'owner@example.com', destination_type: 'EMAIL' }] } };
const NONE = { ok: true, status: 200, data: { destinations: [] } };

const run = async (dest, post, send = AR.sendAccessRequest) => {
  const call = async (path, opts = {}) => {
    if ((opts.method || 'GET') === 'GET' && path.startsWith('/api/3.0/rfa/destinations/')) return dest;
    if (opts.method === 'POST' && path === '/api/3.0/rfa/requests') return post;
    if (path.startsWith('/api/2.1/unity-catalog/catalogs')) return { ok: true, status: 200, data: { catalogs: [{ name: 'main' }] } };
    return { ok: false, status: 404, data: {} };
  };
  return send({ call, who: WHO, statements: [GRANT], host: HOST });
};

const broken = (got) => [
  ...(got.sent || (got.links || []).some((l) => l.url === `${HOST}/explore/data/main/s/orders?activeTab=permissions`) ? [] : ['no form link to open']),
];

test('D-RFA-2A: the API takes the request, so it is sent in the App', async () => {
  const got = await run(DEST, { ok: true, status: 200, data: {} });
  assert.equal(got.sent, true);
  assert.deepEqual(got.destinations, ['owner@example.com']);
});

test('D-RFA-2A: a refused send and a missing destination both hand back the Databricks form link', async () => {
  for (const got of [await run(DEST, { ok: false, status: 403, data: { message: 'refused' } }), await run(NONE, null)]) {
    assert.equal(got.sent, false);
    assert.deepEqual(broken(got), []);
  }
});

test('D-RFA-2A must-fail: a send that drops the form link is caught', async () => {
  const dropsLinks = async (args) => ({ ...(await AR.sendAccessRequest(args)), links: [] });
  const got = await run(NONE, null, dropsLinks);
  assert.deepEqual(broken(got), ['no form link to open']);
});
