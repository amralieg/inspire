// C46 slow walk: every implement request re-ran the session check (launch record, scope listing, one probe per scope table) for a person who
// did not launch the session. With many tables in scope and a busy warehouse each request queued behind that work. A check that let the
// person in is kept briefly, so a burst of requests costs one check; a refusal is never kept.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const many = Array.from({ length: 40 }, (_v, i) => `main.s.t${i}`).join(',');
const path = `/api/inspire/steps?${W.DB}&session_id=${W.OPEN}`;
const warehouseCalls = () => S.state.calls.filter((c) => c.path === '/api/2.0/sql/statements' && /__inspire_launch|LIMIT 0/.test(c.statement || ''));

// REQ-806 (C76 fix806o), first so no earlier test has read the run yet: a run's scope and launcher never change after it starts, so a second person's check of it reads neither again
// (only their own read probes); the Review's check waited for both, one after the other, on a busy warehouse.
const factReads = () => S.state.calls.filter((c) => c.path === '/api/2.0/sql/statements' && /__inspire_launch|schemas_str, tables_str FROM/.test(c.statement || '')).length;
test('the scope and the launcher of a run are read once: another person\'s check of the run reads neither again', async () => {
  await W.seed();
  W.world.extraScope = { [W.OPEN]: { business_name: 'OpenCo', tables_str: 'main.s.t1' } };
  assert.equal((await S.request('GET', path, { person: W.LAUNCHER })).status, 200);
  const afterFirst = factReads();
  assert.ok(afterFirst >= 2, `the first check reads the scope and the launcher (${afterFirst} reads)`);
  const second = await S.request('GET', path, { person: W.COLLEAGUE });
  assert.equal(second.status, 200, second.text.slice(0, 200));
  assert.equal(factReads(), afterFirst, 'the colleague\'s check read the scope or the launch record again');
  assert.equal((await S.request('GET', `/api/inspire/steps?${W.DB}&session_id=${W.SECRET}`, { person: W.READER })).status, 403, 'a refusal still refuses');
});

test('a colleague who may read the scope opens ten requests of one session with one check', async () => {
  await W.seed();
  W.world.extraScope = { [W.OPEN]: { business_name: 'OpenCo', tables_str: many } };
  const first = await S.request('GET', path, { person: W.COLLEAGUE });
  assert.equal(first.status, 200, first.text.slice(0, 200));
  const afterFirst = warehouseCalls().length;
  assert.ok(afterFirst > 0, 'the first request checks the scope');
  for (let i = 0; i < 9; i += 1) assert.equal((await S.request('GET', path, { person: W.COLLEAGUE })).status, 200);
  assert.equal(warehouseCalls().length, afterFirst, 'the nine requests after the first read no launch record and probe no table again');
});

test('a refusal is not kept: the reader is refused again on every request', async () => {
  await W.seed();
  for (let i = 0; i < 3; i += 1) assert.equal((await S.request('GET', `/api/inspire/steps?${W.DB}&session_id=${W.SECRET}`, { person: W.READER })).status, 403);
});

