// REQ-379 (Amr 16 Nov): wildcard in the filter name: `segment*` finds names starting with segment, `*segment` names ending with it, `segment` or `*segment*` names containing it.
const test = require('node:test');
const assert = require('node:assert/strict');
const DM = require('../lib/dataManagement');

// Reads a pattern the way Databricks ILIKE does (backslash escapes, % any run, _ one character, case ignored).
function ilike(name, pattern) {
  let re = '^';
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    if (ch === '\\' && i + 1 < pattern.length) { re += pattern[i + 1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); i += 1; }
    else if (ch === '%') re += '.*';
    else if (ch === '_') re += '.';
    else re += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`${re}$`, 'is').test(name);
}
const NAMES = ['segment', 'Segment_code', 'customer_segment', 'my_segment_id', 'brand'];
const found = (text) => NAMES.filter((n) => ilike(n, DM.likePatternOf(text))).sort();

test('REQ-379: segment* starts with, *segment ends with, segment and *segment* contain', () => {
  assert.deepEqual(found('segment*'), ['Segment_code', 'segment']);
  assert.deepEqual(found('*segment'), ['customer_segment', 'segment']);
  assert.deepEqual(found('segment'), ['Segment_code', 'customer_segment', 'my_segment_id', 'segment']);
  assert.deepEqual(found('*segment*'), found('segment'));
  assert.equal(DM.likePatternOf('*'), null, 'a bare star names nothing');
});

const { makeApp, listen } = require('./support/implementApp');

test('REQ-379: POST /api/data-management/columns sends segment* as starts-with, *segment as ends-with, segment and *segment* as contains', async () => {
  const made = makeApp({ statements: { 'ILIKE :q': () => ({ rows: [] }) } });
  const srv = await listen(made.app);
  try {
    const sent = {};
    for (const q of ['segment*', '*segment', 'segment', '*segment*']) {
      const resp = await fetch(`${srv.url}/api/data-management/columns?warehouse_id=wh1`, { method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'owner@example.com' },
        body: JSON.stringify({ q, scope: { catalogs: ['main'], schemas: [], tables: [] } }) });
      assert.equal(resp.status, 200);
      const call = made.sqlCalls.filter((c) => /ILIKE :q/.test(c.sql)).pop();
      sent[q] = call.parameters.find((p) => p.name === 'q').value;
    }
    assert.deepEqual(sent, { 'segment*': 'segment%', '*segment': '%segment', segment: '%segment%', '*segment*': '%segment%' });
  } finally {
    srv.close?.();
  }
});
