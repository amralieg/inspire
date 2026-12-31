import test from 'node:test';
import assert from 'node:assert/strict';
import { makeApiPostJson } from '../src/lib/apiClient.js';

// REQ-1217 (C67-START-SYNC-ROUTES): a start route that answers 202 starting after 3 s must not block the page; the client follows the one follow route until the launch's own answer arrives.
const reply = (status, data) => ({ ok: status < 400, status, json: async () => data, text: async () => JSON.stringify(data), headers: new Map() });

test('REQ-1217: a start route answering 202 starting twice is followed on the launch route until its own answer', async () => {
  const asked = [];
  const polls = [reply(202, { state: 'starting', launch_id: 'L9' }), reply(202, { state: 'starting', launch_id: 'L9' }), reply(200, { plan_id: 'p9' })];
  const saved = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    asked.push(`${init.method || 'GET'} ${url}`);
    return String(url).startsWith('/api/run/launch/') ? polls.shift() : reply(202, { state: 'starting', launch_id: 'L9' });
  };
  try {
    const got = await makeApiPostJson({})('/api/run/plan/launch', { business_name: 'Example Co' });
    assert.deepEqual(got, { plan_id: 'p9' });
    assert.equal(asked[0], 'POST /api/run/plan/launch');
    assert.ok(asked.slice(1).every((a) => a === 'GET /api/run/launch/L9'), asked.join(' | '));
  } finally { globalThis.fetch = saved; }
});
