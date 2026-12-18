// REQ-479: the walk's pure checks catch a permission message and a recipient named twice, and keep a clean Build answer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { permissionMessages, namedTwice, discoveryRunBody, followRunLaunch, useCaseRows, pickUseCaseId } from '../walk479lib.mjs';

test('REQ-479 must-fail: permission text and a doubled recipient are caught', () => {
  assert.deepEqual(permissionMessages('Permission Required: Inspire cannot share t. PERMISSION_DENIED'), ['Permission Required', 'Inspire cannot', 'PERMISSION_DENIED']);
  assert.deepEqual(namedTwice('Send this to a@x.com, a@x.com and b@x.com: GRANT it.'), ['a@x.com']);
});
test('REQ-479 must-keep: a clean Build answer passes', () => {
  assert.deepEqual(permissionMessages('{"status":"ready","warnings":[]}'), []);
  assert.deepEqual(namedTwice('Share with a@x.com and b@x.com. Owner a@x.com built it.'), []);
});
test('REQ-479 must-fail: a Discover run names its tables in the 01_uc_metadata widget (empty UC Metadata failed run 1114493798216628)', () => {
  const b = discoveryRunBody({ business: 'Access check', db: 'c.s', wh: 'w1', tables: ['c.s.a', 'c.s.b'], out: './o' });
  assert.equal(b.params['01_uc_metadata'], 'c.s.a,c.s.b');
  assert.equal(b.params['02_inspire_database'], 'c.s');
  assert.equal(b.params['15_operation'], 'Discover Use Cases');
  assert.deepEqual([b.inspire_database, b.warehouse_id], ['c.s', 'w1']);
  assert.ok(!('tables' in b.params) && !('catalogs' in b.params));
});
test('REQ-479 must-fail: a 202 starting launch is followed on /api/run/launch/:id until the run id arrives (run 812372297910798 recorded 202 as FAIL)', async () => {
  const seen = [];
  const answers = [{ status: 202, ok: true, json: { state: 'starting', launch_id: 'L1' } }, { status: 200, ok: true, json: { run_id: 42 } }];
  const send = async (m, p) => { seen.push(`${m} ${p}`); return answers.shift(); };
  const first = await send('POST', '/api/run');
  const done = await followRunLaunch(first, send, { pollMs: 1, maxMs: 1000 });
  assert.equal(done.json.run_id, 42);
  assert.deepEqual(seen, ['POST /api/run', 'GET /api/run/launch/L1']);
});
test('REQ-479 must-keep: a launch that never finishes times out, and a direct 200 is returned untouched', async () => {
  const forever = { status: 202, ok: true, json: { state: 'starting', launch_id: 'L2' } };
  await assert.rejects(followRunLaunch(forever, async () => forever, { pollMs: 1, maxMs: 20 }), /still starting/);
  const direct = { status: 200, ok: true, json: { run_id: 7 } };
  assert.equal(await followRunLaunch(direct, async () => { throw new Error('no poll'); }, { pollMs: 1 }), direct);
});
test('REQ-479 must-fail: the walk builds on a use case id the session holds, not a hardcoded N01-U01 (run 545953284511719: 404 "No use case N01-U01 in this session")', () => {
  const json = { usecases: [{ id: 'N02-U03', No: 'N02-U03' }, { id: 'N02-U04' }] };
  assert.equal(useCaseRows(json).length, 2);
  assert.equal(pickUseCaseId(json, ''), 'N02-U03');
  assert.equal(pickUseCaseId(json, 'N02-U04'), 'N02-U04');
  assert.equal(pickUseCaseId({ use_cases: [{ use_case_id: 'N01-U05' }] }, ''), 'N01-U05');
  assert.equal(pickUseCaseId([{ No: 'N03-U01' }], ''), 'N03-U01');
  assert.equal(pickUseCaseId({ usecases: [] }, ''), '');
});
