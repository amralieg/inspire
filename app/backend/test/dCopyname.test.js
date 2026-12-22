// D-COPYNAME (REQ-669 copies): two different samples whose copy names would be the same inside one copy request are refused with a plain message.
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');
const { makeApp, listen } = require('./support/implementApp');

const SPEC = {
  use_case_id: 'N01-U01', use_case_name: 'Assess water assets',
  config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' },
  outputs: { dashboard: true, genie_space: true, alert: false, app: true, app_name: 'riverside-assets', app_access: 'sp' },
};
const RESULT = 'main.inspire.out';
test('D-COPYNAME: the clash check names both samples and the copy name; distinct and repeated samples pass', () => {
  assert.equal(typeof I.sampleCopyClash, 'function');
  const msg = I.sampleCopyClash(RESULT, ['samples.a_b.c', 'samples.a.b_c']);
  assert.match(msg, /samples\.a_b\.c/); assert.match(msg, /samples\.a\.b_c/); assert.match(msg, /a_b_c/);
  assert.equal(I.sampleCopyClash(RESULT, ['samples.a.x', 'samples.b.x']), '');
  assert.equal(I.sampleCopyClash(RESULT, ['samples.a.x', 'samples.a.x']), '', 'the same sample twice is one copy, not a clash');
});

test('D-COPYNAME: submit refuses a request whose two samples would copy to one name, and runs no copy SQL', async () => {
  const A = 'samples.a_b.c'; const B = 'samples.a.b_c';
  const denied = (t) => `[INSUFFICIENT_PERMISSIONS] Insufficient privileges: User does not have SELECT on Table '${t}'.`;
  const made = makeApp({
    useCase: { id: 'N01-U01', use_case: 'Assess sales', primary_table: A, tables_involved: `${A}, ${B}` },
    me: { applicationId: 'app-sp-2', displayName: 'riverside-assets' }, appMe: { applicationId: 'app-sp-2', displayName: 'riverside-assets' },
    tokenKind: 'app', forwardedToken: 'person-tok', history: [], columns: [],
    sqlDeniedFor: { tok: { '`samples`.`a_b`.`c`': denied(A), '`samples`.`a`.`b_c`': denied(B) } },
  });
  const srv = await listen(made.app);
  try {
    const r = await fetch(`${srv.url}/api/inspire/implement/submit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', spec: SPEC }) });
    const text = await r.text();
    assert.notEqual(r.status, 200, text);
    assert.match(text, /same copy name|copy name/i);
    assert.equal(made.jobs.length, 0);
    assert.equal(made.sqlCalls.some((c) => /CREATE TABLE/.test(c.sql)), false);
  } finally { await srv.close(); }
});
