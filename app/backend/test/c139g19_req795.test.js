// REQ-795: Request access calls the Request for Access API itself; it does not just open the Databricks page.
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const fs = require('node:fs');
const AR = require('../lib/accessRequest');
const REAL = require.resolve('../lib/accessRequest');

const WHO = 'signed-in@example.com';
const GRANT = `GRANT SELECT ON TABLE \`main\`.\`s\`.\`orders\` TO \`${WHO}\``;
const DEST = { ok: true, status: 200, data: { destinations: [{ destination_id: 'owner@example.com', destination_type: 'EMAIL' }] } };

const run = async (post, mod = AR) => {
  const calls = [];
  const call = async (path, opts = {}) => {
    const method = opts.method || 'GET';
    calls.push(`${method} ${path}`);
    if (method === 'GET' && path === '/api/3.0/rfa/destinations/table/main.s.orders') return DEST;
    if (method === 'POST' && path === '/api/3.0/rfa/requests') return post;
    return { ok: false, status: 404, data: {} };
  };
  const got = await mod.sendAccessRequest({ call, who: WHO, statements: [GRANT] });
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

// A copy of the real accessRequest.js with one planted change, compiled under the real path so its requires resolve; nothing is written to disk.
const loadMutated = (from, to) => {
  const src = fs.readFileSync(REAL, 'utf8');
  assert.ok(src.includes(from), `the mutation target is in accessRequest.js: ${from}`);
  const m = new Module(REAL, module);
  m.filename = REAL;
  m.paths = Module._nodeModulePaths(require('node:path').dirname(REAL));
  m._compile(src.split(from).join(to), REAL);
  return m.exports;
};

test('must-fail: the real accessRequest.js with the Request for Access POST replaced by opening a page fails the same checks', async () => {
  const POST = "'/api/3.0/rfa/requests', { method: 'POST'";
  const mutant = loadMutated(POST, "'/api/3.0/rfa/requests-page', { method: 'GET'");
  const result = await run({ ok: true, status: 200, data: {} }, mutant);
  assert.ok(broken(result).includes('the API was never called'), JSON.stringify(broken(result)));
  const unmutated = await run({ ok: true, status: 200, data: {} }, loadMutated(POST, POST));
  assert.deepEqual(broken(unmutated), [], 'an unchanged copy keeps the behaviour');
});
