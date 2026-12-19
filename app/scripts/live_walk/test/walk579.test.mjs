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
import { GRANTS, copyExpected } from '../walk579.mjs';
test('REQ-579: the permission dialog walk expects GRANT lines only, each ending with a semicolon, and enough of them to need a scroll', () => {
  const t = copyExpected(GRANTS).split('\n');
  assert.equal(t.length, GRANTS.length); assert.ok(t.length >= 12);
  assert.ok(t.every((l) => /^GRANT .*;$/.test(l)));
  assert.equal(copyExpected(['GRANT A;']), 'GRANT A;');
});
test('REQ-579: the Match start carries the data scope the run validates (01_uc_metadata), else the run fails "UC Metadata is required"', async () => {
  let sent = null;
  await settleStart(async (url, init) => { sent = JSON.parse(init.body); return { status: 200, json: { session_id: '5', run_id: '6' } }; }, CASES, defaults, 3, 1, 'cat.schema');
  assert.equal(sent.params['01_uc_metadata'], 'cat.schema');
  assert.ok(sent.params['00_business_name']);
});
import { refusable } from '../walk579.mjs';
test('REQ-579: the walk refuses only reads that raise the Permission Required dialog (never /api/showcase, a bare fetch that raises none)', () => {
  assert.equal(refusable('GET', '/api/showcase'), false);
  assert.equal(refusable('GET', '/api/defaults'), false);
  assert.equal(refusable('GET', '/api/run/366916474125286'), true);
  assert.equal(refusable('GET', '/api/run/launch/L1'), false);
  assert.equal(refusable('POST', '/api/run/366916474125286'), false);
});
