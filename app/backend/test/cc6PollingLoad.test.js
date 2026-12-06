// REQ-806 item 10, CC-6: N parallel browser tabs polling one run. Each poll of the run log costs a stated number of warehouse statements,
// reads only (no duplicate writes), and the total is at most tabs x polls x that cost (linear, no lockout).
// Steps cost 4: three are the session access check (scope, launch record, table probe) repeated every poll for every tab.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const TABS = 5;
const POLLS = 4;
const MAX_STATEMENTS_PER_POLL = { steps: 4, session: 3 };
const q = (extra = '') => `inspire_database=main.inspire&warehouse_id=wh1&session_id=5001${extra}`;
const sqlCalls = () => S.state.calls.filter((c) => c.statement);

for (const [label, path] of [['steps', `/api/inspire/steps?${q()}`], ['steps since', `/api/inspire/steps?${q('&since=2026-01-31T12:00:00.000Z')}`], ['session', `/api/inspire/session?${q()}`]]) {
  const bound = MAX_STATEMENTS_PER_POLL[label.split(' ')[0]];
  test(`CC-6 ${label}: ${TABS} tabs x ${POLLS} polls stay within ${bound} statements a poll and write nothing`, async () => {
    S.reset();
    await S.request('GET', path); // warm: first-use table checks are not part of the steady poll rate
    S.state.calls = [];
    const answers = await Promise.all(Array.from({ length: TABS }, async () => {
      const out = [];
      for (let i = 0; i < POLLS; i += 1) out.push(await S.request('GET', path));
      return out;
    }));
    for (const got of answers.flat()) assert.ok(got.status < 400 || got.status === 403, `${label}: no lockout, got ${got.status} ${got.text.slice(0, 120)}`);
    const sql = sqlCalls();
    assert.ok(sql.length <= TABS * POLLS * bound, `${label}: ${sql.length} statements for ${TABS * POLLS} polls, bound ${TABS * POLLS * bound}`);
    const writes = sql.filter((c) => /^\s*(INSERT|UPDATE|DELETE|MERGE|CREATE|ALTER)\b/i.test(c.statement));
    assert.deepEqual(writes.map((c) => c.statement.slice(0, 80)), [], `${label}: a poll writes nothing`);
  });
}

// Product decision (not made here): a short per-person, per-session cache of the access verdict would cut a steps poll from 4 statements to 1,
// at the price of a revoked grant staying visible for the cache time. Until the owner picks the time, the bound above stands.
test.skip('CC-6 OPEN: parallel tabs share one access verdict per person and session', () => {});
