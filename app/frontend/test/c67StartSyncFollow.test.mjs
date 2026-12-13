import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeApiFetch, makeApiPostJson } from '../src/lib/apiClient.js';

// C67-START-SYNC-ROUTES: a start route that answers 202 { state: 'starting', launch_id } is followed on GET /api/run/launch/:id until its own answer arrives.
const starting = { state: 'starting', launch_id: 'L1', message: 'still starting' };
const reply = (status, data) => ({ ok: status < 400, status, json: async () => data, text: async () => JSON.stringify(data), headers: new Map() });

async function withServer(posted, run) {
  const asked = [];
  const polls = [reply(202, starting), reply(200, posted)];
  const saved = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    asked.push(`${init.method || 'GET'} ${url}`);
    return String(url).startsWith('/api/run/launch/') ? polls.shift() : reply(202, starting);
  };
  try { return await run(asked); } finally { globalThis.fetch = saved; }
}

test('a JSON write that answers 202 starting returns the answer of the launch, and asks the one follow route', async () => {
  await withServer({ plan_id: 'p1', runs: [{ run_no: 1, run_id: '7' }] }, async (asked) => {
    const got = await makeApiPostJson({})('/api/inspire/plan/start', { business_name: 'Example Co' });
    assert.deepEqual(got, { plan_id: 'p1', runs: [{ run_no: 1, run_id: '7' }] });
    assert.deepEqual(asked, ['POST /api/inspire/plan/start', 'GET /api/run/launch/L1', 'GET /api/run/launch/L1']);
  });
});

test('apiFetch follows a write only when the caller asks (the launch pages follow with their own words), and the demo start asks', async () => {
  await withServer({ ok: true, inspire_run_id: '9' }, async () => {
    const asked = await makeApiFetch({})('/api/demo-data/start', { method: 'POST', body: '{}', follow: true });
    assert.equal(asked.inspire_run_id, '9');
  });
  await withServer({ run_id: '1' }, async () => {
    assert.equal((await makeApiFetch({})('/api/run', { method: 'POST', body: '{}' })).state, 'starting', 'no follow unless asked');
  });
  assert.match(readFileSync(new URL('../src/pages/GenerateDataPage.jsx', import.meta.url), 'utf8'), /apiFetch\('\/api\/demo-data\/start', \{\s+method: 'POST',\s+follow: true/);
});
