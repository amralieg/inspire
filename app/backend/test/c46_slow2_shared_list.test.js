// C46 slow2: the cross-session routes fired together by a page load read the session list once, and a refusal is never reused.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => { delete process.env.INSPIRE_VALUE_TOTALS_TTL_MS; process.env.INSPIRE_VALUE_TOTALS_TTL_MS = '0'; S.stopServer(); });
const listReads = () => S.state.calls.filter((c) => c.path === '/api/2.0/sql/statements' && /__inspire_session/.test(c.statement || '') && /ORDER BY/.test(c.statement || '') && /LIMIT 1001/.test(c.statement || '')).length;

const SESSIONS = `/api/inspire/sessions?${W.DB}&all=1`;
const OTHERS = { portfolio: `/api/inspire/portfolio?${W.DB}`, totals: `/api/inspire/value/totals?${W.DB}`, 'sessions twice': SESSIONS };
async function cost(paths) {
  await W.seed();
  require('../server').forgetSessionChecks();
  process.env.INSPIRE_VALUE_TOTALS_TTL_MS = '30000';
  const before = listReads();
  const answers = await Promise.all(paths.map((p) => S.request('GET', p, { person: W.COLLEAGUE })));
  for (const a of answers) assert.equal(a.status, 200, a.text.slice(0, 200));
  return listReads() - before;
}
for (const [name, path] of Object.entries(OTHERS)) {
  test(`sessions and ${name} fired together read the session list as often as sessions alone`, async () => {
    const one = await cost([SESSIONS]);
    assert.ok(one > 0, 'the list is read');
    assert.equal(await cost([SESSIONS, path]), one);
  });
}
test('four cross-session routes fired together read the session list once', async () => {
  const one = await cost([SESSIONS]);
  assert.equal(await cost([SESSIONS, SESSIONS, OTHERS.portfolio, OTHERS.totals]), one);
});
