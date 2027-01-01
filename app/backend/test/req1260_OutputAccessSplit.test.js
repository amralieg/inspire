const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');
const I = require('../lib/inspireImplement');

const SOURCE = 'main.s.orders';
const NEW = 'main.inspire.churn_out';
const preflight = async (extra) => {
  const { app, sqlCalls } = makeApp({ useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: SOURCE, tables_involved: SOURCE }, tokenKind: 'app',
    forwardedToken: 'person-tok', readableTables: { tok: [SOURCE] }, sqlLatencyFor: (sql) => (/table_privileges/.test(sql) ? 3000 : 400), ...extra });
  const srv = await listen(app);
  try {
    const r = await fetch(`${srv.url}/api/inspire/implement/preflight?inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01&result_table=${NEW}&dashboard=1&capabilities=1`);
    return { status: r.status, data: await r.json(), sqlCalls };
  } finally { await srv.close(); }
};

test('REQ-1260: a new result table does not wait on the seconds-long table_privileges read, so the output check answers within two statements', async () => {
  const got = await preflight({});
  assert.equal(got.status, 200);
  assert.equal(got.data.checks.output.ok, true);
  assert.ok(got.data.timings.output < 1500, `output check took ${got.data.timings.output} ms ${JSON.stringify(got.data.timings)}`);
});

test('REQ-1260: the split read returns the same rows as the one statement, for an existing table and for a new one', async () => {
  const grants = [{ level: 'table', privilege: 'MODIFY', principal: 'amr@x' }];
  const base = [{ level: 'catalog', privilege: 'OWNER', principal: 'admins' }, { level: 'schema', privilege: 'USE_SCHEMA', principal: 'amr@x' }];
  for (const owner of [[{ level: 'table', privilege: 'OWNER', principal: 'amr@x' }], []]) {
    const answer = (st) => [...(st.sql.includes('.catalogs ') ? [...base, ...owner] : []), ...(st.sql.includes('.table_privileges ') && owner.length ? grants : [])];
    const asked = [];
    const rows = await I.readOutputAccess(async (st) => { asked.push(st.sql); return answer(st); }, NEW);
    assert.deepEqual(rows, answer(I.outputAccessStatement(NEW)));
    assert.equal(asked.length, 2);
    assert.ok(asked.every((sql) => !(sql.includes('.catalogs ') && sql.includes('.table_privileges '))));
  }
});
