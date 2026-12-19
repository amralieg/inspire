import test from 'node:test'; import assert from 'node:assert/strict';
import { settleStart, CASES } from '../walk579.mjs';
const defaults = async () => ({ inspireDatabase: 'db', warehouseId: 'wh' });
test('REQ-579: the walker follows a 202 launch to the session and run (must-fail on a walker that reads the 202 body)', async () => {
  const seen = []; let polls = 0;
  const call = async (url) => {
    seen.push(url);
    if (url.endsWith('/match/start')) return { status: 202, json: { state: 'starting', launch_id: 'L1' } };
    polls += 1;
    return polls < 3 ? { status: 202, json: { state: 'starting' } } : { status: 200, json: { session_id: '77', run_id: '9' } };
  };
  const got = await settleStart(call, CASES, defaults, 10, 1);
  assert.equal(got.session_id, '77'); assert.equal(got.run_id, '9'); assert.equal(got.status, 200);
  assert.deepEqual(seen.slice(1), ['/api/run/launch/L1', '/api/run/launch/L1', '/api/run/launch/L1']);
});
test('REQ-579: a start answered inline (200) is used as is (must-keep)', async () => {
  const got = await settleStart(async () => ({ status: 200, json: { session_id: '5', run_id: '6' } }), CASES, defaults, 3, 1);
  assert.equal(got.session_id, '5');
});
test('REQ-579: the walker sends the data it matches as 01_uc_metadata (the notebook refuses a Match run with none)', async () => {
  let body = null;
  const call = async (url, init) => { body = JSON.parse(init.body); return { status: 200, json: { session_id: '1', run_id: '2' } }; };
  await settleStart(call, CASES, defaults, 1, 1, { '01_uc_metadata': 'c.s.t1,c.s.t2' });
  assert.deepEqual(body.params, { '01_uc_metadata': 'c.s.t1,c.s.t2' });
});
