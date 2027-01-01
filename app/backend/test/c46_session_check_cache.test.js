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

const sessionReads = () => S.state.calls.filter((c) => c.path === '/api/2.0/sql/statements' && /__inspire_session`|__inspire_launch/.test(c.statement || ''));
for (const userToken of [true, false]) {
  test(`REQ-1539: the launcher's repeat request of one session reads neither its scope nor its launch record again (sign-in token ${userToken})`, async () => {
    await W.seed();
    assert.equal((await S.request('GET', path, { person: W.LAUNCHER, userToken })).status, 200);
    const afterFirst = sessionReads().length;
    assert.ok(afterFirst > 0, 'the first request reads the session');
    for (let i = 0; i < 3; i += 1) assert.equal((await S.request('GET', path, { person: W.LAUNCHER, userToken })).status, 200);
    assert.equal(sessionReads().length, afterFirst, 'a repeat request waits on no warehouse read of the session check');
  });
}
