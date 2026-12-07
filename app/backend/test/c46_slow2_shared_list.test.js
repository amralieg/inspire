// C46 slow2: the cross-session routes fired together by a page load read the session list once, and a refusal is never reused.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => { delete process.env.INSPIRE_VALUE_TOTALS_TTL_MS; process.env.INSPIRE_VALUE_TOTALS_TTL_MS = '0'; S.stopServer(); });
const listReads = () => S.state.calls.filter((c) => c.path === '/api/2.0/sql/statements' && /__inspire_session/.test(c.statement || '') && /ORDER BY/.test(c.statement || '') && /LIMIT 1001/.test(c.statement || '')).length;

test('four cross-session routes fired together read the session list once', async () => {
  await W.seed();
  require('../server').forgetSessionChecks();
  process.env.INSPIRE_VALUE_TOTALS_TTL_MS = '30000';
  let before = listReads();
  assert.equal((await S.request('GET', `/api/inspire/sessions?${W.DB}&all=1`, { person: W.COLLEAGUE })).status, 200);
  const one = listReads() - before; // what one route costs on a cold list (the loader may retry with fewer columns)
  assert.ok(one > 0, 'the list is read');
  require('../server').forgetSessionChecks();
  before = listReads();
  const paths = [`/api/inspire/sessions?${W.DB}&all=1`, `/api/inspire/sessions?${W.DB}&all=1`, `/api/inspire/portfolio?${W.DB}`, `/api/inspire/value/totals?${W.DB}`];
  const answers = await Promise.all(paths.map((p) => S.request('GET', p, { person: W.COLLEAGUE })));
  for (const a of answers) assert.equal(a.status, 200, a.text.slice(0, 200));
  assert.equal(listReads() - before, one, `four routes cost what one costs (${one})`);
});
