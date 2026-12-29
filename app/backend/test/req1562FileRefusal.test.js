const test = require('node:test');
const assert = require('node:assert/strict');
const U = require('../lib/ucReads');

const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(body), json: async () => body });
const REQ = () => ({ dbHost: 'https://ws.example', dbToken: 'app-token', dbTokenKind: 'app', headers: {} });
const dbFetch = async (host, token, path) => (path.includes('/unity-catalog/tables/') ? reply(200, {}) : reply(404, { message: 'not found' }));

test('REQ-1562: a refused volume file path refuses the run with no GRANT and no Permission Required payload', async () => {
  const path = '/Volumes/main/s/v/strategy.pdf';
  const reads = await U.runReadPlan(dbFetch, REQ(), { tables: ['main.s.a'], files: [path] });
  assert.equal(reads.refusal.status, 403);
  assert.deepEqual(reads.refusal.unreadable, [path]);
  assert.equal(reads.refusal.permissions, undefined, JSON.stringify(reads.refusal.permissions));
  assert.doesNotMatch(JSON.stringify(reads.refusal), /GRANT/);
});
